import mongoose from 'mongoose';
import PlatformAdmin from '../models/PlatformAdmin.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { createAuthMiddleware } from './authFactory.js';

// Real wiring of the Super Admin gate. Use it on any platform-level route:
//   router.use(requireSuperAdmin);
export const { requireSuperAdmin } = createAuthMiddleware({
  verifyAccessToken,
  // A malformed id can never match, so we skip the query instead of letting Mongoose throw.
  findAdminById: async (id) => (mongoose.isValidObjectId(id) ? PlatformAdmin.findById(id) : null),
});
