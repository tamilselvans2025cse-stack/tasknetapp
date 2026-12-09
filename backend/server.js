import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import taskRoutes from './routes/tasks.js';

for (const key of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'MONGODB_URI']) {
  if (!process.env[key]) throw new Error(`Set ${key} in backend/.env`);
}

const app = express();
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(origin => origin.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '10kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', app: 'Tasknest API' }));
app.use('/api/tasks', taskRoutes);
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid task ID.' });
  res.status(err.name === 'ValidationError' ? 400 : 500).json({ message: err.name === 'ValidationError' ? err.message : 'Something went wrong on the server.' });
});

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGODB_URI)
  .then(() => app.listen(port, () => console.log(`Tasknest API listening on http://localhost:${port}`)))
  .catch(error => { console.error('Could not connect to MongoDB:', error.message); process.exit(1); });
