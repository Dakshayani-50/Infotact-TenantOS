import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUserQuery } from '../src/utils/userQuery.js';

test('defaults: newest first, 10 per page, no filter', () => {
  const q = buildUserQuery({});
  assert.deepEqual(q.match, {});
  assert.deepEqual(q.sort, { createdAt: -1, _id: -1 });
  assert.equal(q.limit, 10);
  assert.equal(q.organization, '');
});

test('role and status accept only known values', () => {
  assert.equal(buildUserQuery({ role: 'Manager' }).match.role, 'manager');
  assert.equal(buildUserQuery({ role: 'root' }).match.role, undefined);
  assert.equal(buildUserQuery({ status: 'inactive' }).match.status, 'inactive');
  assert.equal(buildUserQuery({ status: 'banned' }).match.status, undefined);
});

test('search covers name, email and code and treats special characters literally', () => {
  const { match } = buildUserQuery({ search: 'a+b@x.io' });
  assert.equal(match.$or.length, 3);
  assert.ok(match.$or[1].email.test('A+B@X.IO'));
  assert.ok(!match.$or[1].email.test('aab@xzio'));
});

test('sort is whitelisted (no sorting by internal fields)', () => {
  assert.deepEqual(buildUserQuery({ sort: 'email', order: 'asc' }).sort, { email: 1, _id: 1 });
  assert.deepEqual(buildUserQuery({ sort: 'organization' }).sort, { createdAt: -1, _id: -1 });
});

test('operator-injection payloads are ignored', () => {
  const q = buildUserQuery({ role: { $ne: 'x' }, search: { $regex: '.' }, organization: { $gt: '' }, sort: { a: 1 } });
  assert.deepEqual(q.match, {});
  assert.equal(q.organization, '');
});
