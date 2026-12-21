import asyncHandler from '../utils/asyncHandler.js';
import * as q from '../services/orgQueries.js';
import { createDashboardHandlers } from './dashboardHandlers.js';

const h = createDashboardHandlers({
  orgStatusCounts: q.orgStatusCounts,
  totalUsers: q.totalUsers,
  orgMonthlyCounts: q.orgMonthlyCounts,
  userMonthlyCounts: q.userMonthlyCounts,
  orgsBefore: q.orgsBefore,
  usersBefore: q.usersBefore,
  usersPerOrganization: q.usersPerOrganization,
  recentOrganizations: q.recentOrganizations,
  recentActivity: q.recentActivity,
});

export const summary = asyncHandler(h.summary);
