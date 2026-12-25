import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

// Boots the real Express app. These cases are all rejected BEFORE any database call, so no database is needed.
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

const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('POST /api/auth/forgot-password with a bad email is 422 with a field error', async () => {
  const res = await post('/api/auth/forgot-password', { email: 'not-an-email' });
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.ok(body.errors.email);
});

test('POST /api/auth/reset-password with a weak password is 422', async () => {
  const res = await post('/api/auth/reset-password', { token: 'a'.repeat(64), password: 'weak' });
  assert.equal(res.status, 422);
  assert.ok((await res.json()).errors.password);
});

test('POST /api/auth/reset-password with a malformed token is 400 and says the link is invalid', async () => {
  const res = await post('/api/auth/reset-password', { token: 'not-a-real-token', password: 'NewPass123' });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.code, 'INVALID_RESET_TOKEN');
  assert.match(body.message, /invalid or has expired/);
});

test('operator-injection bodies are rejected, not passed to the database', async () => {
  assert.equal((await post('/api/auth/forgot-password', { email: { $ne: '' } })).status, 422);
  assert.equal((await post('/api/auth/reset-password', { token: { $ne: '' }, password: 'NewPass123' })).status, 400);
});
