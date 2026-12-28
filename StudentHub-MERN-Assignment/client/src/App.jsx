import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import './App.css';
import {
  LayoutDashboard, CheckSquare, CalendarDays, CircleCheck, Plus, Search,
  Bell, BookOpen, Clock3, MoreHorizontal, Pencil, Trash2, X, ArrowUpRight,
  Sparkles, Menu, GraduationCap, ChevronDown, Filter
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const STORAGE_KEY = 'studenthub-tasks-v1';
const todayISO = () => new Date().toISOString().slice(0, 10);
const dateLabel = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' });
const starterTasks = [];

function readLocal() {
  try { const saved = localStorage.getItem(STORAGE_KEY); return saved ? JSON.parse(saved) : starterTasks; }
  catch { return starterTasks; }
}

function App() {
  const [tasks, setTasks] = useState(readLocal);
  const [activePage, setActivePage] = useState('Dashboard');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking');
  const [form, setForm] = useState({ title: '', subject: '', dueDate: todayISO(), priority: 'Medium', notes: '' });

  useEffect(() => {
    let cancelled = false;
    fetch(`${API}/tasks`).then(r => { if (!r.ok) throw new Error('API unavailable'); return r.json(); })
      .then(data => { if (!cancelled && Array.isArray(data)) { setTasks(data); setApiStatus('connected'); } })
      .catch(() => { if (!cancelled) setApiStatus('local'); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { if (apiStatus !== 'checking') localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }, [tasks, apiStatus]);

  const completed = tasks.filter(t => t.completed).length;
  const pending = tasks.length - completed;
  const overdue = tasks.filter(t => !t.completed && t.dueDate < todayISO()).length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;

  const visibleTasks = useMemo(() => tasks.filter(task => {
    const matchesSearch = `${task.title} ${task.subject}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === 'All' || (filter === 'Pending' && !task.completed) || (filter === 'Completed' && task.completed) || (filter === 'Overdue' && !task.completed && task.dueDate < todayISO());
    const matchesPage = activePage === 'Completed' ? task.completed : activePage === 'My Tasks' ? !task.completed : true;
    return matchesSearch && matchesFilter && matchesPage;
  }).sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [tasks, query, filter, activePage]);

  function openNew() { setEditing(null); setForm({ title: '', subject: '', dueDate: todayISO(), priority: 'Medium', notes: '' }); setModalOpen(true); }
  function openEdit(task) { setEditing(task); setForm({ title: task.title, subject: task.subject || '', dueDate: task.dueDate || todayISO(), priority: task.priority || 'Medium', notes: task.notes || '' }); setModalOpen(true); }

  async function saveTask(e) {
    e.preventDefault();
    const payload = { ...form, completed: editing?.completed || false };
    if (editing) {
      const updated = { ...editing, ...payload };
      setTasks(prev => prev.map(t => t._id === editing._id ? updated : t));
      if (!String(editing._id).startsWith('sample-')) fetch(`${API}/tasks/${editing._id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => {});
    } else {
      const localTask = { ...payload, _id: `local-${Date.now()}` };
      setTasks(prev => [localTask, ...prev]);
      if (apiStatus === 'connected') {
        try { const response = await fetch(`${API}/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); if (response.ok) { const saved = await response.json(); setTasks(prev => prev.map(t => t._id === localTask._id ? saved : t)); } } catch { setApiStatus('local'); }
      }
    }
    setModalOpen(false);
  }

  async function toggleTask(task) {
    const updated = { ...task, completed: !task.completed };
    setTasks(prev => prev.map(t => t._id === task._id ? updated : t));
    if (!String(task._id).startsWith('sample-') && !String(task._id).startsWith('local-')) fetch(`${API}/tasks/${task._id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) }).catch(() => {});
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete “${task.title}”?`)) return;
    setTasks(prev => prev.filter(t => t._id !== task._id));
    if (!String(task._id).startsWith('sample-') && !String(task._id).startsWith('local-')) fetch(`${API}/tasks/${task._id}`, { method: 'DELETE' }).catch(() => {});
  }

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard },
    { label: 'My Tasks', icon: CheckSquare },
    { label: 'Calendar', icon: CalendarDays },
    { label: 'Completed', icon: CircleCheck },
  ];

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><GraduationCap size={22}/></div><span>Student<span className="brand-accent">Hub</span></span></div>
      <div className="menu-label">MENU</div>
      <nav>{navItems.map(item => <button key={item.label} className={`nav-link ${activePage === item.label ? 'active' : ''}`} onClick={() => { setActivePage(item.label); setMobileNav(false); setFilter('All'); }}><item.icon size={18}/><span>{item.label}</span>{item.label === 'My Tasks' && <span className="nav-count">{pending}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="study-card"><div className="study-icon"><Sparkles size={17}/></div><strong>Keep it up!</strong><p>Small steps every day lead to big results.</p><div className="study-progress"><span style={{ width: `${progress}%` }}/></div><small>{progress}% of tasks completed</small></div><div className="profile"><div className="avatar">S</div><div><strong>Student</strong><small>My workspace</small></div><MoreHorizontal size={19} className="profile-more"/></div></div>
    </aside>
    {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Close menu"/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{activePage}</strong></div><div className="top-actions"><div className="api-indicator"><span className={`status-dot ${apiStatus === 'connected' ? 'online' : ''}`}/>{apiStatus === 'connected' ? 'Database connected' : apiStatus === 'local' ? 'Local demo mode' : 'Connecting...'}</div><button className="icon-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">S</div></div></header>
      <section className="page-content">
        <div className="page-heading"><div><div className="eyebrow">STUDENT WORKSPACE</div><h1>{activePage}</h1><p className="page-subtitle">{activePage === 'Dashboard' ? 'Here’s what’s happening with your studies today.' : activePage === 'Calendar' ? 'Keep track of what’s coming up.' : activePage === 'Completed' ? 'Look at everything you’ve accomplished.' : 'Stay on top of your assignments and deadlines.'}</p></div><button className="primary-button" onClick={openNew}><Plus size={18}/> Add New Task</button></div>

        {activePage === 'Dashboard' && <>
          <div className="welcome-banner"><div className="welcome-copy"><div className="welcome-kicker">YOUR PERSONAL STUDY SPACE</div><h2>Welcome back, Student! <span>👋</span></h2><p>Stay organised and keep moving towards your goals.</p><button className="banner-button" onClick={openNew}>Create a task <ArrowUpRight size={15}/></button></div><div className="welcome-art"><div className="art-circle circle-one"/><div className="art-circle circle-two"/><div className="book-stack"><BookOpen size={66} strokeWidth={1.3}/><Sparkles className="art-sparkle" size={23}/></div></div></div>
          <div className="stats-grid">
            <StatCard icon={CheckSquare} label="Total Tasks" value={tasks.length} tone="purple" detail="Across all subjects"/>
            <StatCard icon={Clock3} label="Pending Tasks" value={pending} tone="orange" detail="Still to be completed"/>
            <StatCard icon={CircleCheck} label="Completed" value={completed} tone="green" detail="Great work so far"/>
            <StatCard icon={CalendarDays} label="Overdue" value={overdue} tone="pink" detail="Need your attention"/>
          </div>
          <div className="content-grid"><section className="panel task-panel"><div className="panel-heading"><div><h3>Recent tasks</h3><p>Your latest study activities</p></div><button className="text-button" onClick={() => setActivePage('My Tasks')}>View all <ArrowUpRight size={15}/></button></div><TaskList tasks={visibleTasks.filter(t => !t.completed).slice(0, 4)} onToggle={toggleTask} onEdit={openEdit} onDelete={deleteTask} emptyText="You're all caught up. Add a task to get started!"/></section><section className="panel progress-panel"><div className="panel-heading"><div><h3>Your progress</h3><p>A little progress adds up</p></div><div className="progress-icon"><Sparkles size={17}/></div></div><div className="progress-ring-wrap"><div className="progress-ring" style={{ '--progress': `${progress * 3.6}deg` }}><div><strong>{progress}%</strong><span>completed</span></div></div></div><div className="progress-legend"><span><i className="legend-dot done"/>Completed <b>{completed}</b></span><span><i className="legend-dot todo"/>Pending <b>{pending}</b></span></div><div className="encouragement">{progress === 100 && tasks.length ? 'Amazing! You finished everything.' : 'You’re doing well. Keep the momentum going!'}</div></section></div>
        </>}

        {activePage === 'Calendar' && <section className="panel full-panel"><div className="panel-heading"><div><h3>Upcoming deadlines</h3><p>Tasks arranged by due date</p></div><button className="primary-button small" onClick={openNew}><Plus size={16}/> Add task</button></div><div className="calendar-list">{visibleTasks.length ? visibleTasks.map(task => <div className="calendar-row" key={task._id}><div className="date-tile"><strong>{new Date(`${task.dueDate}T12:00:00`).getDate()}</strong><span>{new Date(`${task.dueDate}T12:00:00`).toLocaleDateString('en', { month: 'short' })}</span></div><div className="calendar-task"><strong className={task.completed ? 'is-done' : ''}>{task.title}</strong><span>{task.subject || 'General'} · {task.completed ? 'Completed' : 'Due date'}</span></div><Priority priority={task.priority}/><button className="icon-button subtle" onClick={() => openEdit(task)} aria-label="Edit task"><Pencil size={16}/></button></div>) : <EmptyState text="No tasks to show. Add your first task."/>}</div></section>}

        {(activePage === 'My Tasks' || activePage === 'Completed') && <section className="panel full-panel"><div className="panel-heading list-toolbar"><div><h3>{activePage === 'Completed' ? 'Completed tasks' : 'All pending tasks'}</h3><p>{visibleTasks.length} {visibleTasks.length === 1 ? 'task' : 'tasks'} in this view</p></div><div className="toolbar-controls"><div className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks..."/></div><div className="filter-box"><Filter size={15}/><select value={filter} onChange={e => setFilter(e.target.value)}><option>All</option><option>Pending</option><option>Completed</option><option>Overdue</option></select><ChevronDown size={14}/></div></div></div><TaskList tasks={visibleTasks} onToggle={toggleTask} onEdit={openEdit} onDelete={deleteTask} emptyText="No tasks found. Try another filter or add a new task."/></section>}
      </section>
      <footer className="footer">Made for your next big achievement <span>✦</span></footer>
    </main>

    {modalOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false); }}><form className="task-modal" onSubmit={saveTask}><div className="modal-heading"><div><span className="eyebrow">STAY ON TRACK</span><h2>{editing ? 'Edit task' : 'Create a new task'}</h2><p>Add the details and make a plan.</p></div><button type="button" className="icon-button" onClick={() => setModalOpen(false)} aria-label="Close"><X size={19}/></button></div><label>Task title<input required maxLength="100" autoFocus placeholder="e.g. Complete assignment draft" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}/></label><label>Subject or module<input placeholder="e.g. Web Development" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}/></label><div className="form-row"><label>Due date<input type="date" required value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })}/></label><label>Priority<select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label></div><label>Notes <span className="optional">(optional)</span><textarea rows="3" placeholder="Add a few details..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}/></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="primary-button"><Plus size={17}/>{editing ? 'Save changes' : 'Create task'}</button></div></form></div>}
  </div>;
}

function StatCard({ icon: Icon, label, value, tone, detail }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-info"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div><div className="stat-arrow"><ArrowUpRight size={16}/></div></div>; }
function Priority({ priority = 'Medium' }) { return <span className={`priority priority-${priority.toLowerCase()}`}><i/>{priority || 'Medium'}</span>; }
function EmptyState({ text }) { return <div className="empty-state"><div className="empty-icon"><CheckSquare size={23}/></div><strong>Nothing here yet</strong><p>{text}</p></div>; }
function TaskList({ tasks, onToggle, onEdit, onDelete, emptyText }) { if (!tasks.length) return <EmptyState text={emptyText}/>; return <div className="task-list">{tasks.map(task => <div className="task-row" key={task._id}><button className={`task-check ${task.completed ? 'checked' : ''}`} onClick={() => onToggle(task)} aria-label={task.completed ? 'Mark as pending' : 'Mark as completed'}>{task.completed && <CircleCheck size={18}/>}</button><div className="task-details"><strong className={task.completed ? 'is-done' : ''}>{task.title}</strong><span>{task.subject || 'General'} <i>·</i> Due {dateLabel(task.dueDate)}</span></div><Priority priority={task.priority}/><div className="task-actions"><button className="icon-button subtle" onClick={() => onEdit(task)} aria-label="Edit task"><Pencil size={15}/></button><button className="icon-button subtle delete-button" onClick={() => onDelete(task)} aria-label="Delete task"><Trash2 size={15}/></button></div></div>)}</div>; }

export default App;
