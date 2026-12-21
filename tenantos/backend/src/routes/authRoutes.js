import { Router } from 'express';
import { login, me } from '../controllers/authController.js';
import { requireSuperAdmin } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimiters.js';

const router = Router();

// POST /api/auth/super-admin/login   body: { email, password }
router.post('/super-admin/login', loginLimiter, login);

// GET /api/auth/me   (requires a valid Super Admin token)
router.get('/me', requireSuperAdmin, me);

export default router;
