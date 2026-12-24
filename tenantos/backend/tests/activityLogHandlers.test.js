import test from 'node:test';
import assert from 'node:assert/strict';
import { createActivityLogHandlers } from '../src/controllers/activityLogHandlers.js';

test('list returns mapped logs, pagination meta and the list of action types', async () => {
  let seen;
  const { list } = createActivityLogHandlers({
    listLogs: async (q) => { seen = q; return { rows: [{ logCode: 'LOG-5001', action: 'organization_suspended', description: 'Acme suspended', organizationCode: 'ORG-1001', organizationName: 'Acme', organization: 'o1', actorId: 'a1', actorName: 'Asha', createdAt: new Date('2026-12-01') }], total: 41 }; },
  });
  const out = {};
  await list({ query: { action: 'organization_suspended', page: '3', from: '2026-12-01' } }, { status() { return this; }, json(b) { out.b = b; return this; } });
  assert.equal(out.b.data[0].id, 'LOG-5001');
  assert.deepEqual(out.b.data[0].organization, { id: 'ORG-1001', name: 'Acme' });
  assert.deepEqual(out.b.data[0].user, { id: 'a1', name: 'Asha' });
  assert.equal(out.b.meta.total, 41);
  assert.equal(out.b.meta.totalPages, 3);
  assert.ok(out.b.meta.actions.includes('login'));
  assert.equal(seen.match.action, 'organization_suspended');
  assert.equal(seen.skip, 40);
});

test('bad dates are a 422 before the database is touched', async () => {
  let called = false;
  const { list } = createActivityLogHandlers({ listLogs: async () => { called = true; return { rows: [], total: 0 }; } });
  await assert.rejects(() => list({ query: { from: 'yesterday' } }, {}), (e) => e.status === 422);
  assert.equal(called, false);
});
