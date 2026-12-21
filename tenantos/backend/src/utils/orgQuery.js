import { escapeRegex, cleanString, oneOf } from './validators.js';
import { parsePagination } from './pagination.js';

export const ORG_STATUSES = ['active', 'suspended', 'pending'];
export const ORG_SORT_FIELDS = ['name', 'subdomain', 'status', 'registeredAt', 'usersCount'];

// Turns the untrusted query string (?search=&status=&sort=&order=&page=&limit=) into a safe MongoDB
// filter, sort and page. Every value is forced to a string and checked against a whitelist, so
// something like ?status[$ne]=x or ?sort=password cannot reach the database.
export function buildOrgQuery(query = {}) {
  const search = cleanString(query.search, { max: 100 });
  const status = oneOf(cleanString(query.status, { max: 20 }).toLowerCase(), ORG_STATUSES);
  const sortField = oneOf(cleanString(query.sort, { max: 30 }), ORG_SORT_FIELDS, 'registeredAt');
  const direction = cleanString(query.order, { max: 4 }).toLowerCase() === 'asc' ? 1 : -1;

  const match = {};
  if (status) match.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    match.$or = [{ name: rx }, { subdomain: rx }, { orgCode: rx }];
  }

  // _id as a final tie-breaker keeps pagination stable when many rows share the same value.
  const sort = { [sortField]: direction, _id: direction };
  return { match, sort, sortField, direction, ...parsePagination(query, { defaultLimit: 10, maxLimit: 100 }) };
}

// "ORG-1001" or a 24-character Mongo id. Anything else is not a valid reference.
export const ORG_CODE_RE = /^ORG-\d+$/i;
