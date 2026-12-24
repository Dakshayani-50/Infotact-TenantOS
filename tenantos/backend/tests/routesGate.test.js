import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

// Boots the REAL Express app (no database needed) and proves that every new route is behind the Super Admin gate.
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/not_used_in_this_test';

let server;
let base;
before(async () => {
  const { createApp } = await import('../src/app.js');
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const ROUTES = [
  ['GET', '/api/super-admin/dashboard'],
  ['GET', '/api/super-admin/organizations'],
  ['GET', '/api/super-admin/organizations/ORG-1001'],
  ['PATCH', '/api/super-admin/organizations/ORG-1001/status'],
  ['GET', '/api/super-admin/users'],
  ['GET', '/api/super-admin/users/stats'],
  ['GET', '/api/super-admin/analytics'],
  ['GET', '/api/super-admin/activity-logs'],
];

const call = (method, path, headers = {}) =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: method === 'PATCH' ? JSON.stringify({ status: 'suspended' }) : undefined });

test('no token: every platform route answers 401', async () => {
  for (const [m, p] of ROUTES) assert.equal((await call(m, p)).status, 401, `${m} ${p}`);
});

test('garbage token: 401', async () => {
  for (const [m, p] of ROUTES) assert.equal((await call(m, p, { Authorization: 'Bearer not.a.token' })).status, 401, `${m} ${p}`);
});

test('a validly signed tenant-admin token is refused with 403', async () => {
  const token = jwt.sign({ sub: 'x', role: 'admin', type: 'tenant' }, process.env.JWT_SECRET, { issuer: 'tenantos-module4', audience: 'tenantos-platform', expiresIn: '1h' });
  for (const [m, p] of ROUTES) assert.equal((await call(m, p, { Authorization: `Bearer ${token}` })).status, 403, `${m} ${p}`);
});
