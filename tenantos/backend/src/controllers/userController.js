import asyncHandler from '../utils/asyncHandler.js';
import * as o from '../services/orgQueries.js';
import * as u from '../services/userQueries.js';
import { createUserHandlers } from './userHandlers.js';

const h = createUserHandlers({
  listUsers: u.listUsers,
  resolveOrganizationId: u.resolveOrganizationId,
  roleCounts: u.roleCounts,
  statusCounts: u.statusCounts,
  userMonthlyCounts: o.userMonthlyCounts,
  usersBefore: o.usersBefore,
  usersPerOrganization: o.usersPerOrganization,
  usersByOrganizationRoles: o.usersByOrganizationRoles,
  newUsersSince: o.newUsersSince,
});

export const list = asyncHandler(h.list);
export const stats = asyncHandler(h.stats);
