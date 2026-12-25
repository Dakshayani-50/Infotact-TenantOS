import bcrypt from 'bcryptjs';
import asyncHandler from '../utils/asyncHandler.js';
import { config } from '../config/env.js';
import { ActivityLog, PlatformAdmin } from '../models/index.js';
import { mailer } from '../services/mailer.js';
import { BCRYPT_ROUNDS } from './authController.js';
import { createPasswordResetHandlers } from './passwordResetHandlers.js';

const h = createPasswordResetHandlers({
  findActiveAdminByEmail: (email) => PlatformAdmin.findOne({ email, status: 'active' }),
  saveResetToken: (admin, hash, expires) =>
    PlatformAdmin.updateOne({ _id: admin._id }, { $set: { resetTokenHash: hash, resetTokenExpires: expires } }),
  // One atomic step: find a still-valid token and consume it while setting the new password.
  resetPasswordWithToken: (hash, passwordHash, now) =>
    PlatformAdmin.findOneAndUpdate(
      { resetTokenHash: hash, resetTokenExpires: { $gt: now }, status: 'active' },
      { $set: { passwordHash }, $unset: { resetTokenHash: '', resetTokenExpires: '' } },
      { new: true },
    ),
  hashPassword: (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS),
  sendResetEmail: (args) => mailer.sendResetEmail(args),
  recordActivity: (entry) => ActivityLog.record(entry),
  buildResetLink: (token) => `${config.frontendUrl}/reset-password?token=${token}`,
  showDevLink: config.devShowResetLink && !config.isProduction, // never in production
});

export const forgotPassword = asyncHandler(h.forgotPassword);
export const resetPassword = asyncHandler(h.resetPassword);
