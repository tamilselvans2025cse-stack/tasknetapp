import { Router } from 'express';
import Task from '../models/Task.js';
import auth from '../middleware/auth.js';

const router = Router();
router.use(auth);

router.get('/', async (req, res, next) => {
  try { res.json(await Task.find({ user: req.userId }).sort({ createdAt: -1 })); }
  catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) return res.status(400).json({ message: 'Invalid request body.' });
    if (typeof req.body.title !== 'string') return res.status(400).json({ message: 'Give your task a title first.' });
    const title = req.body.title.trim();
    if (!title) return res.status(400).json({ message: 'Give your task a title first.' });
    if (title.length > 160) return res.status(400).json({ message: 'Task titles must be 160 characters or fewer.' });
    res.status(201).json(await Task.create({ title, user: req.userId }));
  } catch (error) { next(error); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) return res.status(400).json({ message: 'Invalid request body.' });
    const update = {};
    if (req.body.completed === false) return res.status(400).json({ message: 'Completed tasks stay in Done.' });
    if (req.body.completed === true) update.completed = true;
    if (typeof req.body.title === 'string') {
      if (!req.body.title.trim() || req.body.title.trim().length > 160) return res.status(400).json({ message: 'Task titles must be between 1 and 160 characters.' });
      update.title = req.body.title.trim();
    }
    if (!Object.keys(update).length) return res.status(400).json({ message: 'Provide a task title or completion update.' });
    const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.userId }, update, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json({ message: 'Task deleted.' });
  } catch (error) { next(error); }
});

export default router;
