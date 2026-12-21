import test from 'node:test';
import assert from 'node:assert/strict';
import { createDashboardHandlers } from '../src/controllers/dashboardHandlers.js';

const NOW = new Date('2026-12-21T10:00:00Z');

function setup(overrides = {}) {
  const seen = {};
  const handlers = createDashboardHandlers({
    orgStatusCounts: async () => ({ active: 6, suspended: 2 }), // "pending" is missing on purpose
    totalUsers: async () => 48,
    orgMonthlyCounts: async (from, to) => { seen.orgRange = [from, to]; return { '2026-10': 2, '2026-12': 1 }; },
    userMonthlyCounts: async () => ({ '2026-11': 5 }),
    orgsBefore: async () => 5,
    usersBefore: async () => 40,
    usersPerOrganization: async (n) => { seen.perOrgLimit = n; return [{ id: 'ORG-1001', name: 'Acme', users: 9 }]; },
    recentOrganizations: async (n) => { seen.recentOrgs = n; return [{ orgCode: 'ORG-1008', name: 'Zed', subdomain: 'zed', status: 'pending', registeredAt: NOW, usersCount: 0 }]; },
    recentActivity: async (n) => { seen.recentLogs = n; return [{ logCode: 'LOG-5001', action: 'login', description: 'Signed in', actorName: 'Asha', actorId: 'a1', createdAt: NOW }]; },
    now: () => NOW,
    ...overrides,
  });
  return { handlers, seen };
}

async function summary(handlers, query = {}) {
  const out = {};
  await handlers.summary({ query }, { status(s) { out.status = s; return this; }, json(b) { out.body = b; return this; } });
  return out.body.data;
}

test('stats add up and a missing status counts as zero', async () => {
  const { handlers } = setup();
  const d = await summary(handlers);
  assert.deepEqual(d.stats, {
    totalOrganizations: 8, activeOrganizations: 6, suspendedOrganizations: 2, pendingOrganizations: 0,
    totalUsers: 48, newOrganizations: 3, newUsers: 5,
  });
  assert.deepEqual(d.statusDistribution.map((s) => s.status), ['active', 'suspended', 'pending']);
});

test('default range is 12 months ending in the current month, with zero-filled months', async () => {
  const { handlers, seen } = setup();
  const d = await summary(handlers);
  assert.equal(d.range, '12m');
  assert.equal(d.organizationGrowth.length, 12);
  assert.equal(d.organizationGrowth[0].key, '2026-01');
  assert.equal(d.organizationGrowth[11].key, '2026-12');
  assert.equal(seen.orgRange[0].toISOString(), '2026-01-01T00:00:00.000Z');
});

test('cumulative growth starts from the number that existed before the range', async () => {
  const { handlers } = setup();
  const d = await summary(handlers, { range: '3m' });
  assert.deepEqual(d.organizationGrowth.map((m) => [m.key, m.count, m.cumulative]), [
    ['2026-10', 2, 7], ['2026-11', 0, 7], ['2026-12', 1, 8],
  ]);
  assert.equal(d.userGrowth[2].cumulative, 45);
});

test('unknown or non-string range falls back to 12m', async () => {
  const { handlers } = setup();
  for (const range of ['99y', '', { $gt: '' }, ['3m']]) assert.equal((await summary(handlers, { range })).range, '12m');
});

test('recent lists use the shared response shapes and requested sizes', async () => {
  const { handlers, seen } = setup();
  const d = await summary(handlers);
  assert.equal(d.recentRegistrations[0].id, 'ORG-1008');
  assert.equal(d.recentActivity[0].id, 'LOG-5001');
  assert.deepEqual(d.recentActivity[0].user, { id: 'a1', name: 'Asha' });
  assert.equal(d.usersPerOrganization[0].users, 9);
  assert.deepEqual([seen.perOrgLimit, seen.recentOrgs, seen.recentLogs], [10, 5, 8]);
});

test('an empty platform returns zeros, not errors', async () => {
  const { handlers } = setup({
    orgStatusCounts: async () => ({}), totalUsers: async () => 0, orgMonthlyCounts: async () => ({}), userMonthlyCounts: async () => ({}),
    orgsBefore: async () => 0, usersBefore: async () => 0, usersPerOrganization: async () => [], recentOrganizations: async () => [], recentActivity: async () => [],
  });
  const d = await summary(handlers, { range: '6m' });
  assert.equal(d.stats.totalOrganizations, 0);
  assert.equal(d.organizationGrowth.length, 6);
  assert.ok(d.organizationGrowth.every((m) => m.count === 0 && m.cumulative === 0));
});
