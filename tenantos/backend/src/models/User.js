import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { nextSequence } from './Counter.js';

// TENANT users (people who belong to an organization). These are NOT platform administrators.
// INTEGRATION NOTE: Module 3 (RBAC) probably owns this collection. Module 4 only READS it for statistics.
// Point USERS_COLLECTION at the shared collection and adapt field names if needed.
// Passwords are deliberately absent: tenant authentication belongs to Module 3.
const userSchema = new mongoose.Schema(
  {
    userCode: { type: String, unique: true, sparse: true }, // readable ID: USR-2001
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    role: { type: String, enum: ['admin', 'manager', 'viewer'], default: 'viewer' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { collection: config.collections.users },
);

userSchema.index({ organization: 1, email: 1 }, { unique: true });

userSchema.pre('validate', async function assignCode() {
  if (this.isNew && !this.userCode) this.userCode = `USR-${await nextSequence('user', 2000)}`;
});

export default mongoose.models.User || mongoose.model('User', userSchema);
