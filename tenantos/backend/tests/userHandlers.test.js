import test from 'node:test';
import assert from 'node:assert/strict';
import { createUserHandlers } from '../src/controllers/userHandlers.js';

const NOW = new Date('2026-12-21T10:00:00Z');
const ORG = { _id: 'o1', orgCode: 'ORG-1001', name: 'Acme' };

function setup(overrides = {}) {
  const calls = { list: [] };
  const handlers = createUserHandlers({
    listUsers: async (q) => { calls.list.push(q); return { rows: [{ user: { userCode: 'USR-2001', name: 'Ravi', email: 'r@acme.io', role: 'admin', status: 'active', createdAt: NOW }, org: ORG }], total: 31 }; },
    resolveOrganizationId: async (ref) => (ref === 'ORG-1001' ? 'o1' : null),
    roleCounts: async () => ({ admin: 5, viewer: 20 }),
    statusCounts: async () => ({ active: 22, inactive: 3 }),
    userMonthlyCounts: async () => ({ '2026-11': 4, '2026-12': 6 }),
    usersBefore: async () => 15,
    usersPerOrganization: async () => [{ id: 'ORG-1001', name: 'Acme', users: 9 }],
    now: () => NOW,
    ...overrides,
  });
  return { handlers, calls };
}
const run = async (fn, req) => {
  const out = {};
  await fn({ query: {}, ...req }, { status(s) { out.status = s; return this; }, json(b) { out.body = b; return this; } });
  return out.body;
};

test('list maps users with their organization and returns meta', async () => {
  const { handlers } = setup();
  const body = await run(handlers.list, { query: { page: '2' } });
  assert.equal(body.data[0].id, 'USR-2001');
  assert.equal(body.data[0].organizationName, 'Acme');
  assert.equal(body.data[0].organizationId, 'ORG-1001');
  assert.deepEqual(body.meta, { page: 2, limit: 10, total: 31, totalPages: 4 });
  assert.equal(body.data[0].password, undefined);
});

test('filtering by organization code resolves it to an id', async () => {
  const { handlers, calls } = setup();
  await run(handlers.list, { query: { organization: 'ORG-1001', role: 'admin' } });
  assert.equal(calls.list[0].match.organization, 'o1');
  assert.equal(calls.list[0].match.role, 'admin');
});

test('an unknown organization gives an empty page and never queries users', async () => {
  const { handlers, calls } = setup();
  const body = await run(handlers.list, { query: { organization: 'ORG-9999' } });
  assert.deepEqual(body.data, []);
  assert.equal(body.meta.total, 0);
  assert.equal(calls.list.length, 0);
});

test('stats: all roles present (missing = 0), totals and growth', async () => {
  const { handlers } = setup();
  const { data } = await run(handlers.stats, { query: { range: '3m' } });
  assert.deepEqual(data.roleDistribution, [{ role: 'admin', count: 5 }, { role: 'manager', count: 0 }, { role: 'viewer', count: 20 }]);
  assert.equal(data.total, 25);
  assert.equal(data.active, 22);
  assert.equal(data.inactive, 3);
  assert.equal(data.newUsers, 10);
  assert.deepEqual(data.userGrowth.map((m) => [m.key, m.count, m.cumulative]), [['2026-10', 0, 15], ['2026-11', 4, 19], ['2026-12', 6, 25]]);
});

test('stats rejects a bad custom range with 422', async () => {
  const { handlers } = setup();
  await assert.rejects(() => run(handlers.stats, { query: { from: 'nope', to: '2026-12-01' } }), (e) => e.status === 422);
});

test('stats include users by organization with role split and the last-30-days count', async () => {
  let since;
  const { handlers } = setup({
    usersByOrganizationRoles: async (n) => { assert.equal(n, 10); return [{ id: 'ORG-1001', name: 'Acme', total: 9, admin: 2, manager: 3, viewer: 4 }]; },
    newUsersSince: async (d) => { since = d; return 7; },
  });
  const { data } = await run(handlers.stats, { query: {} });
  assert.deepEqual(data.usersByOrganization, [{ id: 'ORG-1001', name: 'Acme', total: 9, admin: 2, manager: 3, viewer: 4 }]);
  assert.equal(data.newUsersLast30Days, 7);
  assert.equal(since.toISOString(), '2026-11-21T10:00:00.000Z');
});
