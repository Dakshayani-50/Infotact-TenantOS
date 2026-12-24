import mongoose from 'mongoose';
import { Organization, User, ActivityLog } from '../models/index.js';
import { ORG_CODE_RE } from '../utils/orgQuery.js';

// MongoDB queries for the users, analytics and activity-log endpoints.
// (Organization/dashboard queries are in orgQueries.js.)

export async function listUsers({ match, sort, skip, limit }) {
  const [users, total] = await Promise.all([
    User.find(match).sort(sort).skip(skip).limit(limit).collation({ locale: 'en' }).lean(),
    User.countDocuments(match),
  ]);
  const ids = [...new Set(users.map((u) => String(u.organization)))];
  const orgs = ids.length ? await Organization.find({ _id: { $in: ids } }).select('orgCode name').lean() : [];
  const byId = new Map(orgs.map((o) => [String(o._id), o]));
  return { rows: users.map((user) => ({ user, org: byId.get(String(user.organization)) || null })), total };
}

export async function resolveOrganizationId(ref) {
  const value = String(ref || '');
  let org = null;
  if (ORG_CODE_RE.test(value)) org = await Organization.findOne({ orgCode: value.toUpperCase() }).select('_id').lean();
  else if (mongoose.isValidObjectId(value)) org = await Organization.findById(value).select('_id').lean();
  return org?._id ?? null;
}

const groupCounts = async (field) => {
  const rows = await User.aggregate([{ $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
};
export const roleCounts = () => groupCounts('role');
export const statusCounts = () => groupCounts('status');

export async function listLogs({ match, sort, skip, limit }) {
  const [rows, total] = await Promise.all([
    ActivityLog.find(match).sort(sort).skip(skip).limit(limit).lean(),
    ActivityLog.countDocuments(match),
  ]);
  return { rows, total };
}
