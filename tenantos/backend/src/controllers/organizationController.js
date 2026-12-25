import asyncHandler from '../utils/asyncHandler.js';
import * as q from '../services/orgQueries.js';
import { createOrganizationHandlers } from './organizationHandlers.js';

// Real wiring: the organization rules + the MongoDB queries.
const h = createOrganizationHandlers({
  listOrganizations: q.listOrganizations,
  findOrganization: q.findOrganization,
  countUsers: q.countUsers,
  saveStatus: q.saveStatus,
  recordActivity: q.recordActivity,
  orgDetailsExtras: q.orgDetailsExtras,
});

export const list = asyncHandler(h.list);
export const details = asyncHandler(h.details);
export const changeStatus = asyncHandler(h.changeStatus);
