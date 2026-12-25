import asyncHandler from '../utils/asyncHandler.js';
import * as o from '../services/orgQueries.js';
import * as u from '../services/userQueries.js';
import { createAnalyticsHandlers } from './analyticsHandlers.js';

const h = createAnalyticsHandlers({
  orgStatusCounts: o.orgStatusCounts,
  roleCounts: u.roleCounts,
  orgMonthlyCounts: o.orgMonthlyCounts,
  userMonthlyCounts: o.userMonthlyCounts,
  orgsBefore: o.orgsBefore,
  usersBefore: o.usersBefore,
  usersPerOrganization: o.usersPerOrganization,
  usersByOrganizationRoles: o.usersByOrganizationRoles,
  orgsBetween: o.orgsBetween,
  usersBetween: o.usersBetween,
});

export const summary = asyncHandler(h.summary);
