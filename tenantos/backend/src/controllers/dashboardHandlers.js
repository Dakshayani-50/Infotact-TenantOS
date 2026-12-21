import { ok } from '../utils/response.js';
import { orgDto, logDto } from '../utils/dto.js';
import { addMonthsUTC, startOfMonthUTC, buildMonthBuckets, fillSeries, rangeToMonths } from '../utils/months.js';
import { cleanString, oneOf } from '../utils/validators.js';
import { ORG_STATUSES } from '../utils/orgQuery.js';

export const RANGES = ['3m', '6m', '12m'];

// Dashboard numbers, assembled from small data helpers that are passed in (so it can be tested
// without a database). The real MongoDB queries are in dashboardController.js.
export function createDashboardHandlers({
  orgStatusCounts, // () => { active: n, suspended: n, pending: n }   (missing keys allowed)
  totalUsers, // () => n
  orgMonthlyCounts, // (from, to) => { '2026-11': n }
  userMonthlyCounts, // (from, to) => { '2026-11': n }
  orgsBefore, // (date) => n
  usersBefore, // (date) => n
  usersPerOrganization, // (limit) => [{ id, name, users }]
  recentOrganizations, // (limit) => [org rows]
  recentActivity, // (limit) => [log rows]
  now = () => new Date(),
}) {
  // GET /dashboard?range=3m|6m|12m
  const summary = async (req, res) => {
    const range = oneOf(cleanString(req.query?.range, { max: 4 }), RANGES, '12m');
    const current = now();
    const from = addMonthsUTC(startOfMonthUTC(current), -(rangeToMonths(range) - 1));
    const buckets = buildMonthBuckets(from, current);

    const [statusRaw, users, orgCounts, userCounts, orgBase, userBase, perOrg, recentOrgs, recentLogs] = await Promise.all([
      orgStatusCounts(),
      totalUsers(),
      orgMonthlyCounts(from, current),
      userMonthlyCounts(from, current),
      orgsBefore(from),
      usersBefore(from),
      usersPerOrganization(10),
      recentOrganizations(5),
      recentActivity(8),
    ]);

    const statusDistribution = ORG_STATUSES.map((status) => ({ status, count: statusRaw?.[status] || 0 }));
    const totalOrganizations = statusDistribution.reduce((sum, s) => sum + s.count, 0);
    const countOf = (status) => statusDistribution.find((s) => s.status === status).count;

    const organizationGrowth = fillSeries(buckets, orgCounts, orgBase);
    const userGrowth = fillSeries(buckets, userCounts, userBase);

    return ok(res, {
      range,
      stats: {
        totalOrganizations,
        activeOrganizations: countOf('active'),
        suspendedOrganizations: countOf('suspended'),
        pendingOrganizations: countOf('pending'),
        totalUsers: users,
        newOrganizations: organizationGrowth.reduce((s, m) => s + m.count, 0),
        newUsers: userGrowth.reduce((s, m) => s + m.count, 0),
      },
      organizationGrowth,
      userGrowth,
      statusDistribution,
      usersPerOrganization: perOrg,
      recentRegistrations: recentOrgs.map(orgDto),
      recentActivity: recentLogs.map(logDto),
    });
  };

  return { summary };
}
