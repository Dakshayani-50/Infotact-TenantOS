import { Router } from 'express';
import { login, me } from '../controllers/authController.js';
import { requireSuperAdmin } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimiters.js';
import { forgotPasswordLimiter, resetPasswordLimiter } from '../middleware/resetLimiters.js';
import { forgotPassword, resetPassword } from '../controllers/passwordResetController.js';

const router = Router();

// POST /api/auth/super-admin/login   body: { email, password }
router.post('/super-admin/login', loginLimiter, login);

// POST /api/auth/forgot-password   body: { email }              (always the same reply, whether or not the email exists)
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);

// POST /api/auth/reset-password    body: { token, password }
router.post('/reset-password', resetPasswordLimiter, resetPassword);

// GET /api/auth/me   (requires a valid Super Admin token)
router.get('/me', requireSuperAdmin, me);

export default router;
