import { ok } from '../utils/response.js';
import { resolveRange } from '../utils/dateRange.js';
import { fillSeries } from '../utils/months.js';
import { ORG_STATUSES } from '../utils/orgQuery.js';
import { USER_ROLES } from '../utils/userQuery.js';

const round1 = (n) => Math.round(n * 10) / 10;
// Percent change versus the previous period. null when there was nothing to compare with.
const pctChange = (current, previous) => (previous === 0 ? null : round1(((current - previous) / previous) * 100));

// GET /analytics?range=3m|6m|12m   or   ?from=YYYY-MM-DD&to=YYYY-MM-DD
// Everything the Analytics page charts, in one response. Each series is ready for a chart and a CSV export.
export function createAnalyticsHandlers({
  orgStatusCounts, roleCounts, orgMonthlyCounts, userMonthlyCounts, orgsBefore, usersBefore, usersPerOrganization,
  usersByOrganizationRoles = async () => [], // (limit) => [{ id, name, total, admin, manager, viewer }]
  orgsBetween = async () => 0, // (from, to) => n   (for the previous-period comparison)
  usersBetween = async () => 0,
  now = () => new Date(),
}) {
  const summary = async (req, res) => {
    const range = resolveRange(req.query, now());
    // The previous period is the same length, immediately before this one.
    const span = range.to.getTime() - range.from.getTime();
    const prevFrom = new Date(range.from.getTime() - span);
    const [statuses, roles, orgCounts, userCounts, orgBase, userBase, perOrg, comparison, prevOrgs, prevUsers] = await Promise.all([
      orgStatusCounts(),
      roleCounts(),
      orgMonthlyCounts(range.from, range.to),
      userMonthlyCounts(range.from, range.to),
      orgsBefore(range.from),
      usersBefore(range.from),
      usersPerOrganization(10),
      usersByOrganizationRoles(10),
      orgsBetween(prevFrom, range.from),
      usersBetween(prevFrom, range.from),
    ]);

    const organizationGrowth = fillSeries(range.buckets, orgCounts, orgBase);
    const userGrowth = fillSeries(range.buckets, userCounts, userBase);
    const statusDistribution = ORG_STATUSES.map((status) => ({ status, count: statuses?.[status] || 0 }));
    const roleDistribution = USER_ROLES.map((role) => ({ role, count: roles?.[role] || 0 }));

    const newOrganizations = organizationGrowth.reduce((s, m) => s + m.count, 0);
    const newUsers = userGrowth.reduce((s, m) => s + m.count, 0);
    const totalOrganizations = statusDistribution.reduce((s, x) => s + x.count, 0);
    const totalUsers = roleDistribution.reduce((s, x) => s + x.count, 0);
    const active = statusDistribution.find((s) => s.status === 'active').count;

    return ok(res, {
      range: { key: range.key, from: range.from.toISOString(), to: range.to.toISOString() },
      summary: {
        newOrganizations,
        previousNewOrganizations: prevOrgs,
        organizationGrowthPct: pctChange(newOrganizations, prevOrgs),
        newUsers,
        previousNewUsers: prevUsers,
        userGrowthPct: pctChange(newUsers, prevUsers),
        activeOrganizationRate: totalOrganizations ? round1((active / totalOrganizations) * 100) : 0, // percent
        averageUsersPerOrganization: totalOrganizations ? round1(totalUsers / totalOrganizations) : 0,
      },
      organizationGrowth,
      userGrowth,
      statusDistribution,
      roleDistribution,
      usersPerOrganization: perOrg,
      organizationUserComparison: comparison,
    });
  };
  return { summary };
}
