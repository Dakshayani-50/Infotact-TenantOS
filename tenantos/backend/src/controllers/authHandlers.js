import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { adminDto } from '../utils/dto.js';
import { cleanString, isEmail } from '../utils/validators.js';

export const INVALID_LOGIN = 'Invalid email or password.';

// Login and "who am I" handlers. Dependencies are passed in so the rules can be tested
// without a database. The real wiring is in authController.js.
export function createAuthHandlers({ findAdminByEmail, comparePassword, dummyHash, signAccessToken, markLogin, recordLogin }) {
  const login = asyncHandler(async (req, res) => {
    const email = cleanString(req.body?.email, { max: 254 }).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const errors = {};
    if (!isEmail(email)) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Password is required.';
    if (Object.keys(errors).length) throw new ApiError('Validation failed.', 422, errors);

    const admin = await findAdminByEmail(email);

    // Always run a password comparison, even when the email is unknown. Otherwise a fast
    // "no such user" reply would reveal which emails are registered.
    const passwordMatches = await comparePassword(password, admin?.passwordHash || dummyHash);

    // Same message for "unknown email" and "wrong password" so nobody can probe for accounts.
    if (!admin || !admin.passwordHash || !passwordMatches) throw new ApiError(INVALID_LOGIN, 401);

    // Status is checked only AFTER the password is proven right, so these messages cannot be
    // used by a stranger to learn anything about an account.
    if (admin.status === 'pending') {
      throw new ApiError('Your account is awaiting approval by an existing Super Admin.', 403, undefined, 'PENDING_APPROVAL');
    }
    if (admin.status !== 'active') {
      throw new ApiError('This account has been disabled.', 403, undefined, 'ACCOUNT_DISABLED');
    }

    await markLogin(admin);
    try {
      await recordLogin(admin);
    } catch (err) {
      // A failed audit entry for a sign-in should not lock the admin out, but it must not go unnoticed.
      console.error('Could not record login activity:', err.message);
    }

    return ok(res, { token: signAccessToken(admin), user: adminDto(admin) });
  });

  // requireSuperAdmin has already loaded and verified req.admin
  const me = (req, res) => ok(res, { user: adminDto(req.admin) });

  return { login, me };
}
