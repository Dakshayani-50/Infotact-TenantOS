import { escapeRegex, cleanString, oneOf, parseIsoDate } from './validators.js';
import { parsePagination } from './pagination.js';
import ApiError from './ApiError.js';

// Must match ACTIONS in models/ActivityLog.js (a test checks they stay in sync).
export const LOG_ACTIONS = ['organization_created', 'organization_activated', 'organization_suspended', 'user_registered', 'admin_action', 'login'];

// GET /activity-logs?search=&action=&from=YYYY-MM-DD&to=YYYY-MM-DD&page=&limit=
// "to" is inclusive: the whole of that day is included.
export function buildLogQuery(query = {}) {
  const search = cleanString(query.search, { max: 100 });
  const action = oneOf(cleanString(query.action, { max: 40 }), LOG_ACTIONS);
  const rawFrom = cleanString(query.from, { max: 10 });
  const rawTo = cleanString(query.to, { max: 10 });

  const errors = {};
  const from = rawFrom ? parseIsoDate(rawFrom) : null;
  const to = rawTo ? parseIsoDate(rawTo) : null;
  if (rawFrom && !from) errors.from = 'Use the format YYYY-MM-DD.';
  if (rawTo && !to) errors.to = 'Use the format YYYY-MM-DD.';
  if (from && to && from > to) errors.to = 'The end date must not be before the start date.';
  if (Object.keys(errors).length) throw new ApiError('Validation failed.', 422, errors);

  const match = {};
  if (action) match.action = action;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    match.$or = [{ description: rx }, { organizationName: rx }, { actorName: rx }, { logCode: rx }];
  }
  if (from || to) {
    match.createdAt = {};
    if (from) match.createdAt.$gte = from;
    if (to) match.createdAt.$lt = new Date(to.getTime() + 24 * 60 * 60 * 1000);
  }
  return { match, sort: { createdAt: -1, _id: -1 }, ...parsePagination(query, { defaultLimit: 20, maxLimit: 100 }) };
}
