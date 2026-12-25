import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyticsHandlers } from '../src/controllers/analyticsHandlers.js';

const NOW = new Date('2026-12-21T10:00:00Z');
function setup(o = {}) {
  const seen = {};
  const h = createAnalyticsHandlers({
    orgStatusCounts: async () => ({ active: 6, suspended: 2, pending: 2 }),
    roleCounts: async () => ({ admin: 10, manager: 10, viewer: 25 }),
    orgMonthlyCounts: async (f, t) => { seen.range = [f, t]; return { '2026-12': 2 }; },
    userMonthlyCounts: async () => ({ '2026-11': 3, '2026-12': 2 }),
    orgsBefore: async () => 8,
    usersBefore: async () => 40,
    usersPerOrganization: async () => [],
    now: () => NOW,
    ...o,
  });
  return { h, seen };
}
const get = async (h, query) => { const out = {}; await h.summary({ query }, { status() { return this; }, json(b) { out.b = b; return this; } }); return out.b.data; };

test('summary numbers and rounding', async () => {
  const { h } = setup();
  const d = await get(h, { range: '3m' });
  assert.equal(d.range.key, '3m');
  assert.equal(d.summary.newOrganizations, 2);
  assert.equal(d.summary.newUsers, 5);
  assert.equal(d.summary.activeOrganizationRate, 60);
  assert.equal(d.summary.averageUsersPerOrganization, 4.5);
  assert.equal(d.roleDistribution.length, 3);
  assert.equal(d.userGrowth.at(-1).cumulative, 45);
});

test('custom range passes exact bounds to the data layer', async () => {
  const { h, seen } = setup();
  const d = await get(h, { from: '2026-11-10', to: '2026-12-05' });
  assert.equal(d.range.key, 'custom');
  assert.equal(seen.range[0].toISOString(), '2026-11-10T00:00:00.000Z');
  assert.equal(seen.range[1].toISOString(), '2026-12-05T23:59:59.999Z');
  assert.equal(d.organizationGrowth.length, 2);
});

test('an empty platform gives zeros and no division errors', async () => {
  const { h } = setup({ orgStatusCounts: async () => ({}), roleCounts: async () => ({}), orgMonthlyCounts: async () => ({}), userMonthlyCounts: async () => ({}), orgsBefore: async () => 0, usersBefore: async () => 0 });
  const d = await get(h, {});
  assert.equal(d.summary.activeOrganizationRate, 0);
  assert.equal(d.summary.averageUsersPerOrganization, 0);
});

test('invalid range is a 422', async () => {
  const { h } = setup();
  await assert.rejects(() => get(h, { from: '2026-12-05', to: '2026-12-01' }), (e) => e.status === 422);
});

test('previous-period comparison: same length, immediately before, with percent change', async () => {
  const seen = [];
  const { h } = setup({
    orgsBetween: async (f, t) => { seen.push([f.toISOString(), t.toISOString()]); return 1; },
    usersBetween: async () => 0,
    usersByOrganizationRoles: async () => [{ id: 'ORG-1001', name: 'Acme', total: 3, admin: 1, manager: 1, viewer: 1 }],
  });
  const d = await get(h, { from: '2026-11-01', to: '2026-11-30' }); // 30 days (to the last ms of the 30th)
  assert.equal(seen[0][1], '2026-11-01T00:00:00.000Z'); // previous period ends where this one starts
  assert.ok(seen[0][0] < seen[0][1]);
  assert.equal(d.summary.previousNewOrganizations, 1);
  assert.equal(d.summary.newOrganizations, 0);
  assert.equal(d.summary.organizationGrowthPct, -100);
  assert.equal(d.summary.userGrowthPct, null); // 5 new users vs 0 before: nothing to compare with
  assert.equal(d.summary.previousNewUsers, 0);
  assert.equal(d.organizationUserComparison[0].total, 3);
});

test('percent change is rounded to one decimal', async () => {
  const { h } = setup({ orgsBetween: async () => 3, usersBetween: async () => 3 });
  const d = await get(h, { range: '3m' });
  assert.equal(d.summary.organizationGrowthPct, -33.3); // 2 now vs 3 before
  assert.equal(d.summary.userGrowthPct, 66.7); // 5 now vs 3 before
});
