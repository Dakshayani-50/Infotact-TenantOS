import mongoose from 'mongoose';

// Tiny helper collection that hands out readable sequence numbers (ORG-1001, USR-2001, LOG-5001).
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }, { collection: 'tenantos_counters' });

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

export async function nextSequence(name, start = 0) {
  const doc = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return start + doc.seq;
}

export default Counter;
