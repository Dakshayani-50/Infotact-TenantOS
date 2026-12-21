import rateLimit from 'express-rate-limit';

// Slows down password guessing. Counts attempts per IP address (kept in memory).
// NOTE: if the app runs on several servers, move this to a shared store such as Redis.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // 10 attempts per IP in that window
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({ success: false, message: 'Too many sign-in attempts. Please wait 15 minutes and try again.', code: 'RATE_LIMITED' }),
});
