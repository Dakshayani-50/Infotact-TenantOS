import ApiError from '../utils/ApiError.js';
import { ok } from '../utils/response.js';
import { cleanString, isEmail, passwordProblem } from '../utils/validators.js';
import { sha256Hex } from '../utils/security.js';
import { createResetToken, isValidResetTokenFormat, RESET_TTL_MINUTES } from '../utils/resetToken.js';

export const FORGOT_MESSAGE = 'If an account exists for that email, a password reset link has been sent.';
export const INVALID_RESET = 'This reset link is invalid or has expired. Request a new one.';

// Forgot / reset password. Dependencies are passed in so every rule can be tested without a database or a mail server.
export function createPasswordResetHandlers({
  findActiveAdminByEmail, // (email) => admin or null. Only ACTIVE accounts can reset.
  saveResetToken, // (admin, tokenHash, expires) => void
  resetPasswordWithToken, // (tokenHash, newPasswordHash, now) => admin or null. Atomic: also deletes the token (single use).
  hashPassword,
  sendResetEmail, // ({ to, name, link }) => Promise
  recordActivity,
  buildResetLink, // (rawToken) => url
  showDevLink = false,
  now = () => new Date(),
  newToken = createResetToken,
  logError = console.error,
}) {
  const audit = async (entry) => {
    try {
      await recordActivity(entry);
    } catch (err) {
      logError('Audit log write failed for password reset:', err);
    }
  };

  // POST /auth/forgot-password   { email }
  // The reply is identical whether or not the email belongs to an account, so the form cannot be used
  // to discover which emails are registered. The email is sent WITHOUT waiting for it, so a slow mail
  // server does not make "known" emails answer more slowly than unknown ones.
  const forgotPassword = async (req, res) => {
    const email = cleanString(req.body?.email, { max: 254 }).toLowerCase();
    if (!isEmail(email)) throw new ApiError('Validation failed.', 422, { email: 'Enter a valid email address.' });

    const admin = await findActiveAdminByEmail(email);
    if (!admin) return ok(res, { message: FORGOT_MESSAGE });

    const { token, hash, expires } = newToken(now());
    await saveResetToken(admin, hash, expires); // replaces any earlier unused link
    const link = buildResetLink(token);

    try {
      Promise.resolve(sendResetEmail({ to: admin.email, name: admin.name, link })).catch((err) => logError('Could not send reset email:', err.message));
    } catch (err) {
      logError('Could not send reset email:', err.message);
    }

    await audit({ action: 'admin_action', description: `Password reset requested for ${admin.name}.`, actor: { id: String(admin._id), name: admin.name, type: 'platform_admin' } });
    return ok(res, { message: FORGOT_MESSAGE, ...(showDevLink ? { devResetLink: link } : {}) });
  };

  // POST /auth/reset-password   { token, password }
  const resetPassword = async (req, res) => {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    // The password is checked first and the link is not used up, so a weak password can simply be retried.
    const problem = passwordProblem(password);
    if (problem) throw new ApiError('Validation failed.', 422, { password: problem });
    if (!isValidResetTokenFormat(token)) throw new ApiError(INVALID_RESET, 400, undefined, 'INVALID_RESET_TOKEN');

    const admin = await resetPasswordWithToken(sha256Hex(token), await hashPassword(password), now());
    if (!admin) throw new ApiError(INVALID_RESET, 400, undefined, 'INVALID_RESET_TOKEN');

    await audit({ action: 'admin_action', description: `${admin.name} reset their password using a reset link.`, actor: { id: String(admin._id), name: admin.name, type: 'platform_admin' } });
    return ok(res, { message: 'Your password has been updated.' });
  };

  return { forgotPassword, resetPassword, ttlMinutes: RESET_TTL_MINUTES };
}
