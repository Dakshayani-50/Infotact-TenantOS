import mongoose from 'mongoose';
import { config } from '../config/env.js';

// Platform (Super Admin) accounts. Kept in their OWN collection on purpose:
// a tenant user can never become a Super Admin just by having a similar record or role value.
const platformAdminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    passwordHash: { type: String, select: false }, // bcrypt hash. Absent for accounts that only use Google/Microsoft.
    // pending  = requested access, cannot sign in until an active Super Admin approves
    // active   = can sign in
    // disabled = blocked
    status: { type: String, enum: ['pending', 'active', 'disabled'], default: 'pending', index: true },
    // Linked sign-in providers: remembers the provider's stable user id ("subject") after first sign-in.
    providers: [{ _id: false, name: { type: String, enum: ['google', 'microsoft'] }, subject: String }],
    requestedVia: { type: String, enum: ['form', 'google', 'microsoft', 'cli'], default: 'form' },
    approvedBy: String,
    lastLoginAt: Date,
    resetTokenHash: { type: String, select: false }, // SHA-256 of the emailed token (the raw token is never stored)
    resetTokenExpires: { type: Date, select: false },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: config.collections.platformAdmins },
);

export default mongoose.models.PlatformAdmin || mongoose.model('PlatformAdmin', platformAdminSchema);
