import mongoose from 'mongoose';
import { Organization, User, ActivityLog } from '../models/index.js';
import { config } from '../config/env.js';
import { ORG_CODE_RE } from '../utils/orgQuery.js';

// All MongoDB queries used by the organizations and dashboard endpoints live here.
// The handlers never touch the database directly.

const usersCountStages = [
  {
    $lookup: {
      from: config.collections.users,
      localField: '_id',
      foreignField: 'organization',
      pipeline: [{ $count: 'n' }],
      as: '_u',
    },
  },
  { $addFields: { usersCount: { $ifNull: [{ $arrayElemAt: ['$_u.n', 0] }, 0] } } },
  { $project: { _u: 0 } },
];

export async function listOrganizations({ match, sort, skip, limit }) {
  const [rows, total] = await Promise.all([
    Organization.aggregate([{ $match: match }, ...usersCountStages, { $sort: sort }, { $skip: skip }, { $limit: limit }]).collation({ locale: 'en' }),
    Organization.countDocuments(match),
  ]);
  return { rows, total };
}

export async function findOrganization(ref) {
  const value = String(ref || '');
  if (ORG_CODE_RE.test(value)) return Organization.findOne({ orgCode: value.toUpperCase() });
  if (mongoose.isValidObjectId(value)) return Organization.findById(value);
  return null; // not a valid reference, so no query is sent
}

export const countUsers = (orgId) => User.countDocuments({ organization: orgId });

export async function saveStatus(org, { status, by }) {
  org.status = status;
  org.statusChangedAt = new Date();
  org.statusChangedBy = by;
  return org.save();
}

export const recordActivity = (entry) => ActivityLog.record(entry);

export async function orgStatusCounts() {
  const rows = await Organization.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
}

export const totalUsers = () => User.countDocuments({});
export const orgsBefore = (date) => Organization.countDocuments({ registeredAt: { $lt: date } });
export const usersBefore = (date) => User.countDocuments({ createdAt: { $lt: date } });

async function monthlyCounts(Model, field, from, to) {
  const rows = await Model.aggregate([
    { $match: { [field]: { $gte: from, $lte: to } } }, // exact bounds, so custom day ranges are accurate
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: `$${field}`, timezone: 'UTC' } }, n: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
}
export const orgMonthlyCounts = (from, to) => monthlyCounts(Organization, 'registeredAt', from, to);
export const userMonthlyCounts = (from, to) => monthlyCounts(User, 'createdAt', from, to);

export async function usersPerOrganization(limit) {
  const rows = await User.aggregate([
    { $group: { _id: '$organization', users: { $sum: 1 } } },
    { $sort: { users: -1, _id: 1 } },
    { $limit: limit },
    { $lookup: { from: config.collections.organizations, localField: '_id', foreignField: '_id', as: 'org' } },
    { $unwind: '$org' },
  ]);
  return rows.map((r) => ({ id: r.org.orgCode || String(r._id), name: r.org.name, users: r.users }));
}

export async function recentOrganizations(limit) {
  return Organization.aggregate([{ $sort: { registeredAt: -1, _id: -1 } }, { $limit: limit }, ...usersCountStages]);
}

export const recentActivity = (limit) => ActivityLog.find({}).sort({ createdAt: -1, _id: -1 }).limit(limit).lean();

// ---- extras used by the organization details dialog, the users page and analytics ----

export async function orgDetailsExtras(orgId) {
  const [roleRows, recentUsers, recentLogs] = await Promise.all([
    User.aggregate([{ $match: { organization: orgId } }, { $group: { _id: '$role', n: { $sum: 1 } } }]),
    User.find({ organization: orgId }).sort({ createdAt: -1, _id: -1 }).limit(5).lean(),
    ActivityLog.find({ organization: orgId }).sort({ createdAt: -1, _id: -1 }).limit(5).lean(),
  ]);
  return { roles: Object.fromEntries(roleRows.map((r) => [r._id, r.n])), recentUsers, recentLogs };
}

// Organizations with the most users, each split by role: [{ id, name, total, admin, manager, viewer }]
export async function usersByOrganizationRoles(limit) {
  const rows = await User.aggregate([
    { $group: { _id: { org: '$organization', role: '$role' }, n: { $sum: 1 } } },
    { $group: { _id: '$_id.org', roles: { $push: { role: '$_id.role', n: '$n' } }, total: { $sum: '$n' } } },
    { $sort: { total: -1, _id: 1 } },
    { $limit: limit },
    { $lookup: { from: config.collections.organizations, localField: '_id', foreignField: '_id', as: 'org' } },
    { $unwind: '$org' },
  ]);
  return rows.map((r) => {
    const by = Object.fromEntries(r.roles.map((x) => [x.role, x.n]));
    return { id: r.org.orgCode || String(r._id), name: r.org.name, total: r.total, admin: by.admin || 0, manager: by.manager || 0, viewer: by.viewer || 0 };
  });
}

export const orgsBetween = (from, to) => Organization.countDocuments({ registeredAt: { $gte: from, $lt: to } });
export const usersBetween = (from, to) => User.countDocuments({ createdAt: { $gte: from, $lt: to } });
export const newUsersSince = (date) => User.countDocuments({ createdAt: { $gte: date } });
