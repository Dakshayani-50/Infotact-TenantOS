import { ok } from '../utils/response.js';
import { buildMeta } from '../utils/pagination.js';
import { userDto } from '../utils/dto.js';
import { buildUserQuery, USER_ROLES, USER_STATUSES } from '../utils/userQuery.js';
import { resolveRange } from '../utils/dateRange.js';
import { fillSeries } from '../utils/months.js';

// Users are tenant users (Module 3 owns them). Module 4 only reads them, for statistics.
export function createUserHandlers({
  listUsers, // ({ match, sort, skip, limit }) => { rows: [{ user, org }], total }
  resolveOrganizationId, // (ORG code or id) => database id, or null if there is no such organization
  roleCounts, // () => { admin: n, ... }
  statusCounts, // () => { active: n, ... }
  userMonthlyCounts, // (from, to) => { '2026-11': n }
  usersBefore, // (date) => n
  usersPerOrganization, // (limit) => [{ id, name, users }]
  usersByOrganizationRoles = async () => [], // (limit) => [{ id, name, total, admin, manager, viewer }]
  newUsersSince = async () => 0, // (date) => n
  now = () => new Date(),
}) {
  // GET /users?search=&role=&status=&organization=&sort=&order=&page=&limit=
  const list = async (req, res) => {
    const q = buildUserQuery(req.query);
    if (q.organization) {
      const orgId = await resolveOrganizationId(q.organization);
      if (!orgId) return ok(res, [], buildMeta(q.page, q.limit, 0)); // unknown organization: nothing to show
      q.match.organization = orgId;
    }
    const { rows, total } = await listUsers(q);
    return ok(res, rows.map(({ user, org }) => userDto(user, org)), buildMeta(q.page, q.limit, total));
  };

  // GET /users/stats?range=3m|6m|12m  (or from=&to=)
  const stats = async (req, res) => {
    const range = resolveRange(req.query, now());
    const current = now();
    const [roles, statuses, counts, base, perOrg, byOrgRoles, last30] = await Promise.all([
      roleCounts(),
      statusCounts(),
      userMonthlyCounts(range.from, range.to),
      usersBefore(range.from),
      usersPerOrganization(10),
      usersByOrganizationRoles(10),
      newUsersSince(new Date(current.getTime() - 30 * 24 * 60 * 60 * 1000)),
    ]);
    const roleDistribution = USER_ROLES.map((role) => ({ role, count: roles?.[role] || 0 }));
    const statusDistribution = USER_STATUSES.map((status) => ({ status, count: statuses?.[status] || 0 }));
    const total = roleDistribution.reduce((s, r) => s + r.count, 0);
    const growth = fillSeries(range.buckets, counts, base);

    return ok(res, {
      range: range.key,
      total,
      active: statusDistribution.find((s) => s.status === 'active').count,
      inactive: statusDistribution.find((s) => s.status === 'inactive').count,
      newUsers: growth.reduce((s, m) => s + m.count, 0),
      newUsersLast30Days: last30,
      roleDistribution,
      statusDistribution,
      userGrowth: growth,
      usersPerOrganization: perOrg,
      usersByOrganization: byOrgRoles,
    });
  };

  return { list, stats };
}
