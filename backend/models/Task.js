import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  completed: { type: Boolean, default: false },
  // Supabase Auth user IDs are UUID strings, not MongoDB ObjectIds.
  user: { type: String, required: true, index: true }
}, { timestamps: true });

export default mongoose.model('Task', taskSchema);
