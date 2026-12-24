import { escapeRegex, cleanString, oneOf } from './validators.js';
import { parsePagination } from './pagination.js';

export const USER_ROLES = ['admin', 'manager', 'viewer'];
export const USER_STATUSES = ['active', 'inactive'];
export const USER_SORT_FIELDS = ['name', 'email', 'role', 'status', 'createdAt'];

// Safe filter/sort/page for GET /users. Same approach as orgQuery.js: strings only, whitelists only.
// "organization" (an ORG code) is resolved to a database id by the handler, not here.
export function buildUserQuery(query = {}) {
  const search = cleanString(query.search, { max: 100 });
  const role = oneOf(cleanString(query.role, { max: 20 }).toLowerCase(), USER_ROLES);
  const status = oneOf(cleanString(query.status, { max: 20 }).toLowerCase(), USER_STATUSES);
  const organization = cleanString(query.organization, { max: 40 });
  const sortField = oneOf(cleanString(query.sort, { max: 30 }), USER_SORT_FIELDS, 'createdAt');
  const direction = cleanString(query.order, { max: 4 }).toLowerCase() === 'asc' ? 1 : -1;

  const match = {};
  if (role) match.role = role;
  if (status) match.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    match.$or = [{ name: rx }, { email: rx }, { userCode: rx }];
  }
  return { match, organization, sort: { [sortField]: direction, _id: direction }, ...parsePagination(query, { defaultLimit: 10, maxLimit: 100 }) };
}
