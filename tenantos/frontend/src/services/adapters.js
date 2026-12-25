// Translates the REAL backend's responses into the shapes the pages already expect
// (the same shapes the sample-data mock returns). Pure functions with no imports,
// so they can be tested with plain Node (see tests/adapters.test.mjs).
//
// Each function takes an API envelope { success, data, meta? } and returns one.

const envelope = (res, data, meta = res.meta) => ({ ...res, data, ...(meta ? { meta } : {}) });

// GET /super-admin/dashboard
export function adaptDashboard(res) {
  const d = res.data;
  return envelope(res, {
    stats: {
      totalOrganizations: d.stats.totalOrganizations,
      totalUsers: d.stats.totalUsers,
      activeOrganizations: d.stats.activeOrganizations,
      suspendedOrganizations: d.stats.suspendedOrganizations,
      pendingOrganizations: d.stats.pendingOrganizations,
      newOrganizationsInRange: d.stats.newOrganizations,
      newUsersInRange: d.stats.newUsers,
    },
    organizationGrowth: d.organizationGrowth,
    userGrowth: d.userGrowth,
    statusDistribution: d.statusDistribution,
    usersByOrganization: d.usersPerOrganization.slice(0, 8).map((o) => ({ name: o.name, users: o.users })),
    recentOrganizations: d.recentRegistrations,
    recentActivities: d.recentActivity,
  });
}

// The pages call it sortBy; the API calls it sort.
export const toOrganizationParams = ({ sortBy, ...rest } = {}) => clean({ ...rest, sort: sortBy });

// Users page: one screen, three backend calls (list + statistics + organization names for the filter).
export function adaptUsers(listRes, statsRes, orgsRes) {
  const s = statsRes.data;
  const count = (role) => s.roleDistribution.find((r) => r.role === role)?.count ?? 0;
  return envelope(
    listRes,
    {
      summary: {
        totalUsers: s.total,
        admins: count('admin'),
        managers: count('manager'),
        viewers: count('viewer'),
        newUsersLast30Days: s.newUsersLast30Days ?? 0,
      },
      roleDistribution: s.roleDistribution,
      usersByOrganization: s.usersByOrganization,
      monthlyNewUsers: s.userGrowth,
      organizations: orgsRes.data.map((o) => ({ id: o.id, name: o.name })),
      users: listRes.data,
    },
    listRes.meta,
  );
}

export const toUserParams = ({ organizationId, ...rest } = {}) => clean({ ...rest, organization: organizationId });

// GET /super-admin/analytics
export function adaptAnalytics(res) {
  const d = res.data;
  const s = d.summary;
  return envelope(res, {
    range: { from: d.range.from, to: d.range.to },
    monthlyOrganizations: d.organizationGrowth,
    monthlyUsers: d.userGrowth,
    statusDistribution: d.statusDistribution,
    organizationUserComparison: d.organizationUserComparison,
    growth: {
      newOrganizations: s.newOrganizations,
      previousNewOrganizations: s.previousNewOrganizations,
      organizationGrowthPct: s.organizationGrowthPct,
      newUsers: s.newUsers,
      previousNewUsers: s.previousNewUsers,
      userGrowthPct: s.userGrowthPct,
      averageUsersPerOrganization: s.averageUsersPerOrganization,
      activeOrganizationRate: s.activeOrganizationRate,
    },
  });
}

// Settings. The profile form also holds the email, but the API only accepts name and phone
// (the email is the sign-in identity).
export const toProfileBody = ({ name, phone } = {}) => ({ name, phone });

// The platform form keeps every value as typed text; the API wants a real number and real booleans.
export function toPlatformConfigBody(form = {}) {
  const body = {
    platformName: form.platformName,
    supportEmail: form.supportEmail,
    defaultNewOrgStatus: form.defaultNewOrgStatus,
    allowSelfRegistration: form.allowSelfRegistration,
    maintenanceMode: form.maintenanceMode,
  };
  const max = form.maxUsersPerOrganization;
  body.maxUsersPerOrganization = typeof max === 'string' && max.trim() !== '' ? Number(max) : max === '' ? 0 : max;
  return body;
}

// Drop empty filters so the URL stays clean (?search= means "no search").
export function clean(params = {}) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null));
}
