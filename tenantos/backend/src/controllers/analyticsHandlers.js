import { ok } from '../utils/response.js';
import { resolveRange } from '../utils/dateRange.js';
import { fillSeries } from '../utils/months.js';
import { ORG_STATUSES } from '../utils/orgQuery.js';
import { USER_ROLES } from '../utils/userQuery.js';

const round1 = (n) => Math.round(n * 10) / 10;

// GET /analytics?range=3m|6m|12m   or   ?from=YYYY-MM-DD&to=YYYY-MM-DD
// Everything the Analytics page charts, in one response. Each series is ready for a chart and a CSV export.
export function createAnalyticsHandlers({
  orgStatusCounts, roleCounts, orgMonthlyCounts, userMonthlyCounts, orgsBefore, usersBefore, usersPerOrganization,
  now = () => new Date(),
}) {
  const summary = async (req, res) => {
    const range = resolveRange(req.query, now());
    const [statuses, roles, orgCounts, userCounts, orgBase, userBase, perOrg] = await Promise.all([
      orgStatusCounts(),
      roleCounts(),
      orgMonthlyCounts(range.from, range.to),
      userMonthlyCounts(range.from, range.to),
      orgsBefore(range.from),
      usersBefore(range.from),
      usersPerOrganization(10),
    ]);

    const organizationGrowth = fillSeries(range.buckets, orgCounts, orgBase);
    const userGrowth = fillSeries(range.buckets, userCounts, userBase);
    const statusDistribution = ORG_STATUSES.map((status) => ({ status, count: statuses?.[status] || 0 }));
    const roleDistribution = USER_ROLES.map((role) => ({ role, count: roles?.[role] || 0 }));

    const totalOrganizations = statusDistribution.reduce((s, x) => s + x.count, 0);
    const totalUsers = roleDistribution.reduce((s, x) => s + x.count, 0);
    const active = statusDistribution.find((s) => s.status === 'active').count;

    return ok(res, {
      range: { key: range.key, from: range.from.toISOString(), to: range.to.toISOString() },
      summary: {
        newOrganizations: organizationGrowth.reduce((s, m) => s + m.count, 0),
        newUsers: userGrowth.reduce((s, m) => s + m.count, 0),
        activeOrganizationRate: totalOrganizations ? round1((active / totalOrganizations) * 100) : 0, // percent
        averageUsersPerOrganization: totalOrganizations ? round1(totalUsers / totalOrganizations) : 0,
      },
      organizationGrowth,
      userGrowth,
      statusDistribution,
      roleDistribution,
      usersPerOrganization: perOrg,
    });
  };
  return { summary };
}
