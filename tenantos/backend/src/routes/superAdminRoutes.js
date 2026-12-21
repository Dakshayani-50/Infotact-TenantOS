import { Router } from 'express';
import { requireSuperAdmin } from '../middleware/auth.js';
import { adminDto } from '../utils/dto.js';
import { ok } from '../utils/response.js';
import { summary } from '../controllers/dashboardController.js';
import { list, details, changeStatus } from '../controllers/organizationController.js';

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

// Users, analytics and activity-log endpoints are added in the next commits.

export default router;
