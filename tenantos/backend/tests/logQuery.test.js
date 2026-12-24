import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLogQuery, LOG_ACTIONS } from '../src/utils/logQuery.js';

test('defaults: newest first, 20 per page', () => {
  const q = buildLogQuery({});
  assert.deepEqual(q.match, {});
  assert.deepEqual(q.sort, { createdAt: -1, _id: -1 });
  assert.equal(q.limit, 20);
});

test('action filter is whitelisted', () => {
  assert.equal(buildLogQuery({ action: 'login' }).match.action, 'login');
  assert.equal(buildLogQuery({ action: 'drop_database' }).match.action, undefined);
});

test('the "to" date includes the whole end day', () => {
  const { match } = buildLogQuery({ from: '2026-12-01', to: '2026-12-03' });
  assert.equal(match.createdAt.$gte.toISOString(), '2026-12-01T00:00:00.000Z');
  assert.equal(match.createdAt.$lt.toISOString(), '2026-12-04T00:00:00.000Z');
});

test('a single bound is allowed', () => {
  assert.deepEqual(Object.keys(buildLogQuery({ from: '2026-12-01' }).match.createdAt), ['$gte']);
  assert.deepEqual(Object.keys(buildLogQuery({ to: '2026-12-01' }).match.createdAt), ['$lt']);
});

test('bad dates are a 422 with a message per field', () => {
  for (const query of [{ from: '2026-13-01' }, { to: '01/12/2026' }, { from: '2026-02-30' }]) {
    assert.throws(() => buildLogQuery(query), (e) => e.status === 422 && Object.keys(e.errors).length === 1);
  }
  assert.throws(() => buildLogQuery({ from: '2026-12-05', to: '2026-12-01' }), (e) => e.status === 422 && Boolean(e.errors.to));
});

test('search covers description, organization, actor and code', () => {
  assert.equal(buildLogQuery({ search: 'acme' }).match.$or.length, 4);
});

test('LOG_ACTIONS matches the ActivityLog model', async () => {
  process.env.JWT_SECRET ||= 'test-secret-test-secret-test-secret-123456';
  process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/unused';
  const { ACTIONS } = await import('../src/models/ActivityLog.js');
  assert.deepEqual([...LOG_ACTIONS], [...ACTIONS]);
});
