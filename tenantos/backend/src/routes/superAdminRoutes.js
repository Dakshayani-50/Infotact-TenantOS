import { Router } from 'express';
import { requireSuperAdmin } from '../middleware/auth.js';
import { adminDto } from '../utils/dto.js';
import { ok } from '../utils/response.js';
import { summary } from '../controllers/dashboardController.js';
import { list, details, changeStatus } from '../controllers/organizationController.js';
import * as userController from '../controllers/userController.js';
import * as analyticsController from '../controllers/analyticsController.js';
import * as activityLogController from '../controllers/activityLogController.js';

const router = Router();

// EVERY route in this file is platform-level, so the gate is applied once, up front.
// A route added below can never be reached without a valid, active Super Admin token.
router.use(requireSuperAdmin);

// Proves the gate works.
router.get('/ping', (req, res) => ok(res, { message: 'Super Admin access granted.', admin: adminDto(req.admin) }));

// Dashboard:      GET   /api/super-admin/dashboard?range=3m|6m|12m
router.get('/dashboard', summary);

// Organizations:  GET   /api/super-admin/organizations?search=&status=&sort=&order=&page=&limit=
//                 GET   /api/super-admin/organizations/:id
//                 PATCH /api/super-admin/organizations/:id/status   { status, reason? }
router.get('/organizations', list);
router.get('/organizations/:id', details);
router.patch('/organizations/:id/status', changeStatus);

// Users:          GET   /api/super-admin/users?search=&role=&status=&organization=&sort=&order=&page=&limit=
//                 GET   /api/super-admin/users/stats?range=3m|6m|12m
router.get('/users/stats', userController.stats); // declared before any /users/:id route
router.get('/users', userController.list);

// Analytics:      GET   /api/super-admin/analytics?range=3m|6m|12m   or   ?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/analytics', analyticsController.summary);

// Activity logs:  GET   /api/super-admin/activity-logs?search=&action=&from=&to=&page=&limit=
router.get('/activity-logs', activityLogController.list);

export default router;
