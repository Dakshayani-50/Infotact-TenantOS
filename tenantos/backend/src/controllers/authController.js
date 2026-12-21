import bcrypt from 'bcryptjs';
import ActivityLog from '../models/ActivityLog.js';
import PlatformAdmin from '../models/PlatformAdmin.js';
import { signAccessToken } from '../utils/tokens.js';
import { adminActor } from '../utils/dto.js';
import { createAuthHandlers } from './authHandlers.js';

// bcrypt "cost". Each +1 doubles the time to hash, which makes password guessing slower.
export const BCRYPT_ROUNDS = 12;

// A throw-away hash used to keep response time the same for unknown emails.
const dummyHash = bcrypt.hashSync('tenantos-timing-protection', BCRYPT_ROUNDS);

export const { login, me } = createAuthHandlers({
  findAdminByEmail: (email) => PlatformAdmin.findOne({ email }).select('+passwordHash'),
  comparePassword: (plain, hash) => bcrypt.compare(plain, hash),
  dummyHash,
  signAccessToken,
  markLogin: (admin) => PlatformAdmin.updateOne({ _id: admin._id }, { $set: { lastLoginAt: new Date() } }),
  recordLogin: (admin) =>
    ActivityLog.record({ action: 'login', description: `${admin.name} signed in`, actor: adminActor(admin) }),
});
