import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOrgQuery, ORG_CODE_RE } from '../src/utils/orgQuery.js';

test('defaults: newest first, page 1, 10 rows, no filter', () => {
  const q = buildOrgQuery({});
  assert.deepEqual(q.match, {});
  assert.deepEqual(q.sort, { registeredAt: -1, _id: -1 });
  assert.equal(q.page, 1);
  assert.equal(q.limit, 10);
  assert.equal(q.skip, 0);
});

test('status filter accepts only known statuses (case-insensitive)', () => {
  assert.equal(buildOrgQuery({ status: 'Suspended' }).match.status, 'suspended');
  assert.equal(buildOrgQuery({ status: 'deleted' }).match.status, undefined);
});

test('search matches name, subdomain and code, and escapes regex characters', () => {
  const { match } = buildOrgQuery({ search: 'a.b(c' });
  assert.equal(match.$or.length, 3);
  assert.ok(match.$or[0].name.test('xa.b(cx'));
  assert.ok(!match.$or[0].name.test('aXb(c')); // "." is literal, not "any character"
});

test('sort field is whitelisted and order defaults to descending', () => {
  assert.deepEqual(buildOrgQuery({ sort: 'name', order: 'asc' }).sort, { name: 1, _id: 1 });
  assert.deepEqual(buildOrgQuery({ sort: 'usersCount' }).sort, { usersCount: -1, _id: -1 });
  assert.deepEqual(buildOrgQuery({ sort: 'passwordHash' }).sort, { registeredAt: -1, _id: -1 });
});

test('operator-injection payloads are ignored, not passed to MongoDB', () => {
  const q = buildOrgQuery({ status: { $ne: 'x' }, search: { $regex: '.*' }, sort: { $where: '1' }, order: ['asc'] });
  assert.deepEqual(q.match, {});
  assert.deepEqual(q.sort, { registeredAt: -1, _id: -1 });
});

test('pagination is clamped', () => {
  const q = buildOrgQuery({ page: '3', limit: '1000' });
  assert.equal(q.limit, 100);
  assert.equal(q.skip, 200);
  assert.equal(buildOrgQuery({ page: '-5', limit: 'abc' }).page, 1);
});

test('organization code pattern', () => {
  assert.ok(ORG_CODE_RE.test('ORG-1001'));
  assert.ok(ORG_CODE_RE.test('org-7'));
  assert.ok(!ORG_CODE_RE.test('ORG-1001; drop'));
  assert.ok(!ORG_CODE_RE.test('1001'));
});
