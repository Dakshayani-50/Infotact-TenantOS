import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrganizationHandlers } from '../src/controllers/organizationHandlers.js';

const ADMIN = { _id: 'a1', name: 'Asha Admin', email: 'asha@tenantos.io' };

function makeOrg(overrides = {}) {
  return { _id: 'o1', orgCode: 'ORG-1001', name: 'Acme Corp', subdomain: 'acme', status: 'active', registeredAt: new Date('2026-01-05'), ...overrides };
}

function setup({ org = makeOrg(), auditFails = false } = {}) {
  const calls = { list: [], saved: [], audit: [], errors: [] };
  const handlers = createOrganizationHandlers({
    listOrganizations: async (q) => { calls.list.push(q); return { rows: [{ ...makeOrg(), usersCount: 7 }], total: 23 }; },
    findOrganization: async (ref) => (org && (ref === org.orgCode || ref === org._id) ? { ...org } : null),
    countUsers: async () => 7,
    saveStatus: async (o, { status, by }) => { calls.saved.push({ status, by }); return { ...o, status, statusChangedBy: by }; },
    recordActivity: async (e) => { calls.audit.push(e); if (auditFails) throw new Error('audit down'); },
    logError: (...a) => calls.errors.push(a),
  });
  return { handlers, calls };
}

async function run(fn, req) {
  const out = {};
  const res = { status(s) { out.status = s; return this; }, json(b) { out.body = b; return this; } };
  let error;
  try { await fn({ query: {}, params: {}, body: {}, admin: ADMIN, ...req }, res); } catch (e) { error = e; }
  return { out, error };
}

test('list returns mapped rows with pagination meta', async () => {
  const { handlers, calls } = setup();
  const { out } = await run(handlers.list, { query: { page: '2', limit: '10', status: 'active' } });
  assert.equal(out.status, 200);
  assert.equal(out.body.data[0].id, 'ORG-1001');
  assert.equal(out.body.data[0].usersCount, 7);
  assert.deepEqual(out.body.meta, { page: 2, limit: 10, total: 23, totalPages: 3 });
  assert.equal(calls.list[0].match.status, 'active');
  assert.equal(calls.list[0].skip, 10);
});

test('details by code returns the organization with its user count', async () => {
  const { handlers } = setup();
  const { out } = await run(handlers.details, { params: { id: 'ORG-1001' } });
  assert.equal(out.body.data.name, 'Acme Corp');
  assert.equal(out.body.data.usersCount, 7);
});

test('details for an unknown organization is 404', async () => {
  const { handlers } = setup();
  const { error } = await run(handlers.details, { params: { id: 'ORG-9999' } });
  assert.equal(error.status, 404);
  assert.equal(error.code, 'ORG_NOT_FOUND');
});

test('suspending saves the change, records who did it, and writes an audit entry with the reason', async () => {
  const { handlers, calls } = setup();
  const { out, error } = await run(handlers.changeStatus, { params: { id: 'ORG-1001' }, body: { status: 'suspended', reason: ' Unpaid invoice ' } });
  assert.equal(error, undefined);
  assert.equal(out.body.data.status, 'suspended');
  assert.deepEqual(calls.saved, [{ status: 'suspended', by: 'Asha Admin' }]);
  assert.equal(calls.audit.length, 1);
  assert.equal(calls.audit[0].action, 'organization_suspended');
  assert.match(calls.audit[0].description, /from active to suspended\. Reason: Unpaid invoice$/);
  assert.deepEqual(calls.audit[0].actor, { id: 'a1', name: 'Asha Admin', type: 'platform_admin' });
});

test('activating a pending organization is allowed and logged as activated', async () => {
  const { handlers, calls } = setup({ org: makeOrg({ status: 'pending' }) });
  const { out } = await run(handlers.changeStatus, { params: { id: 'ORG-1001' }, body: { status: 'active' } });
  assert.equal(out.body.data.status, 'active');
  assert.equal(calls.audit[0].action, 'organization_activated');
  assert.match(calls.audit[0].description, /from pending to active\.$/);
});

test('setting the status it already has is 409 and changes nothing', async () => {
  const { handlers, calls } = setup();
  const { error } = await run(handlers.changeStatus, { params: { id: 'ORG-1001' }, body: { status: 'active' } });
  assert.equal(error.status, 409);
  assert.equal(calls.saved.length, 0);
  assert.equal(calls.audit.length, 0);
});

test('invalid or non-string status is 422 and nothing is looked up or saved', async () => {
  for (const status of ['pending', 'deleted', '', undefined, { $ne: 1 }, ['active']]) {
    const { handlers, calls } = setup();
    const { error } = await run(handlers.changeStatus, { params: { id: 'ORG-1001' }, body: { status } });
    assert.equal(error.status, 422, `status ${JSON.stringify(status)}`);
    assert.ok(error.errors.status);
    assert.equal(calls.saved.length, 0);
  }
});

test('changing the status of an unknown organization is 404', async () => {
  const { handlers, calls } = setup();
  const { error } = await run(handlers.changeStatus, { params: { id: 'ORG-9999' }, body: { status: 'suspended' } });
  assert.equal(error.status, 404);
  assert.equal(calls.saved.length, 0);
});

test('a very long reason is cut to 300 characters', async () => {
  const { handlers, calls } = setup();
  await run(handlers.changeStatus, { params: { id: 'ORG-1001' }, body: { status: 'suspended', reason: 'x'.repeat(1000) } });
  assert.ok(calls.audit[0].description.endsWith(`Reason: ${'x'.repeat(300)}`));
});

test('if the audit write fails the status change still succeeds and the failure is logged', async () => {
  const { handlers, calls } = setup({ auditFails: true });
  const { out, error } = await run(handlers.changeStatus, { params: { id: 'ORG-1001' }, body: { status: 'suspended' } });
  assert.equal(error, undefined);
  assert.equal(out.body.data.status, 'suspended');
  assert.equal(calls.errors.length, 1);
});

test('details include role breakdown, newest users and recent activity for the dialog', async () => {
  const handlers = createOrganizationHandlers({
    listOrganizations: async () => ({ rows: [], total: 0 }),
    findOrganization: async () => makeOrg(),
    countUsers: async () => 3,
    saveStatus: async () => makeOrg(),
    recordActivity: async () => {},
    orgDetailsExtras: async (id) => {
      assert.equal(id, 'o1');
      return {
        roles: { admin: 1, viewer: 2 },
        recentUsers: [{ userCode: 'USR-2001', name: 'Ravi', email: 'r@acme.io', role: 'admin', status: 'active', createdAt: new Date('2026-12-01') }],
        recentLogs: [{ logCode: 'LOG-5001', action: 'organization_created', description: 'Acme registered', organizationName: 'Acme', organizationCode: 'ORG-1001', createdAt: new Date('2026-12-02') }],
      };
    },
  });
  const { out } = await run(handlers.details, { params: { id: 'ORG-1001' } });
  const d = out.body.data;
  assert.deepEqual(d.roleBreakdown, { admin: 1, manager: 0, viewer: 2 });
  assert.equal(d.usersCount, 3);
  assert.equal(d.recentUsers[0].id, 'USR-2001');
  assert.equal(d.recentUsers[0].organizationName, 'Acme Corp');
  assert.equal(d.recentUsers[0].password, undefined);
  assert.equal(d.recentActivities[0].id, 'LOG-5001');
});
