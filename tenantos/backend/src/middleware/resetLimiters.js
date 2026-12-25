import rateLimit from 'express-rate-limit';

const limited = (limit, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ success: false, message, code: 'RATE_LIMITED' }),
  });

// Stops anyone from using the form to flood an inbox, or to guess reset tokens.
export const forgotPasswordLimiter = limited(5, 'Too many reset requests. Please wait 15 minutes and try again.');
export const resetPasswordLimiter = limited(10, 'Too many attempts. Please wait 15 minutes and try again.');
