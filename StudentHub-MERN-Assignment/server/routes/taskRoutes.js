import express from 'express';
import mongoose from 'mongoose';
import Task from '../models/Task.js';

const router = express.Router();
const allowedPriorities = ['Low', 'Medium', 'High'];

function validateTask(body, { partial = false } = {}) {
  const errors = [];
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) errors.push('A task title is required.');
    else if (body.title.trim().length > 100) errors.push('The title must be 100 characters or fewer.');
  }
  if (!partial || body.dueDate !== undefined) {
    if (typeof body.dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) errors.push('A due date is required in YYYY-MM-DD format.');
  }
  if (body.priority !== undefined && !allowedPriorities.includes(body.priority)) errors.push('Priority must be Low, Medium or High.');
  if (body.completed !== undefined && typeof body.completed !== 'boolean') errors.push('Completed must be true or false.');
  if (body.subject !== undefined && typeof body.subject !== 'string') errors.push('Subject must be text.');
  if (body.notes !== undefined && typeof body.notes !== 'string') errors.push('Notes must be text.');
  return errors;
}

function pickTaskFields(body) {
  const fields = {};
  for (const key of ['title', 'subject', 'dueDate', 'priority', 'completed', 'notes']) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  if (typeof fields.title === 'string') fields.title = fields.title.trim();
  if (typeof fields.subject === 'string') fields.subject = fields.subject.trim();
  return fields;
}

// GET /api/tasks — return all tasks, with the nearest deadlines first.
router.get('/', async (_req, res) => {
  try {
    const tasks = await Task.find().sort({ dueDate: 1, createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: 'Could not load tasks.', error: error.message });
  }
});

// POST /api/tasks — create a task in MongoDB.
router.post('/', async (req, res) => {
  const errors = validateTask(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join(' ') });
  try {
    const task = await Task.create(pickTaskFields(req.body));
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ message: 'Could not create task.', error: error.message });
  }
});

// PUT /api/tasks/:id — update an existing MongoDB document.
router.put('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID.' });
  const errors = validateTask(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ message: errors.join(' ') });
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, pickTaskFields(req.body), {
      new: true,
      runValidators: true,
    });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (error) {
    res.status(400).json({ message: 'Could not update task.', error: error.message });
  }
});

// DELETE /api/tasks/:id — remove a task from MongoDB.
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID.' });
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json({ message: 'Task deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Could not delete task.', error: error.message });
  }
});

export default router;
