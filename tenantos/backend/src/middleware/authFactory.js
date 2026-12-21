import ApiError from '../utils/ApiError.js';

// Builds the "Super Admin only" gate. It receives its helpers as arguments (dependency injection)
// so the security rules can be tested without a database or real JWT library.
// The real wiring is in auth.js.
//
// A request is allowed ONLY if ALL of these are true:
//   1. It carries "Authorization: Bearer <token>"
//   2. The token is genuine, unexpired and issued for this platform (verifyAccessToken throws otherwise)
//   3. The token says role = super_admin AND type = platform
//      (a tenant administrator's token from another module is rejected here, even if the signature is valid)
//   4. The account still exists in the platform_admins collection and its status is "active"
export function createAuthMiddleware({ verifyAccessToken, findAdminById }) {
  const requireSuperAdmin = async (req, res, next) => {
    try {
      const [scheme, token] = String(req.headers.authorization || '').split(' ');
      if (scheme?.toLowerCase() !== 'bearer' || !token) {
        throw new ApiError('Authentication required. Send the header "Authorization: Bearer <token>".', 401, undefined, 'NO_TOKEN');
      }

      const payload = verifyAccessToken(token); // throws for bad / expired / foreign tokens -> 401 via errorHandler

      if (payload?.role !== 'super_admin' || payload?.type !== 'platform') {
        throw new ApiError('Super Admin access required.', 403, undefined, 'NOT_SUPER_ADMIN');
      }

      const admin = await findAdminById(payload.sub);
      if (!admin) throw new ApiError('This account no longer exists.', 401, undefined, 'ACCOUNT_NOT_FOUND');
      if (admin.status !== 'active') {
        throw new ApiError('This account is not active.', 403, undefined, 'ACCOUNT_INACTIVE');
      }

      req.admin = admin;
      next();
    } catch (err) {
      next(err);
    }
  };

  return { requireSuperAdmin };
}
