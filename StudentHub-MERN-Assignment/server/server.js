import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import taskRoutes from './routes/taskRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    service: 'StudentHub API',
    api: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/api/tasks', taskRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Unexpected server error.' });
});

async function startServer() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing. Copy .env.example to .env and add your MongoDB connection string.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB.');
  app.listen(PORT, () => console.log(`StudentHub API running at http://localhost:${PORT}`));
}

startServer().catch((error) => {
  console.error(`StudentHub could not start: ${error.message}`);
  process.exit(1);
});
