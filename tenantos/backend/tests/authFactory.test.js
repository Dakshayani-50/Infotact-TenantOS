import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthMiddleware } from '../src/middleware/authFactory.js';
import ApiError from '../src/utils/ApiError.js';

const ACTIVE_ADMIN = { _id: 'a1', name: 'Admin', status: 'active' };

// Builds the gate with fake helpers and runs one request through it.
async function run({ header, payload, admin = ACTIVE_ADMIN, verifyError }) {
  const calls = { findAdminById: [] };
  const { requireSuperAdmin } = createAuthMiddleware({
    verifyAccessToken: (token) => {
      calls.verifiedToken = token;
      if (verifyError) throw verifyError;
      return payload;
    },
    findAdminById: async (id) => {
      calls.findAdminById.push(id);
      return admin;
    },
  });
  const req = { headers: header === undefined ? {} : { authorization: header } };
  let nextArgs = null;
  await requireSuperAdmin(req, {}, (...args) => { nextArgs = args; });
  return { req, err: nextArgs?.[0], passed: nextArgs !== null && nextArgs.length === 0, calls };
}

const VALID = { sub: 'a1', role: 'super_admin', type: 'platform' };

test('a valid Super Admin token is let through and req.admin is set', async () => {
  const { passed, req, calls } = await run({ header: 'Bearer good.token', payload: VALID });
  assert.equal(passed, true);
  assert.equal(req.admin, ACTIVE_ADMIN);
  assert.equal(calls.verifiedToken, 'good.token');
  assert.deepEqual(calls.findAdminById, ['a1']);
});

test('the word "Bearer" is accepted in any letter case', async () => {
  assert.equal((await run({ header: 'bearer t', payload: VALID })).passed, true);
});

test('no Authorization header -> 401 NO_TOKEN', async () => {
  const { err, passed } = await run({ payload: VALID });
  assert.equal(passed, false);
  assert.ok(err instanceof ApiError);
  assert.equal(err.status, 401);
  assert.equal(err.code, 'NO_TOKEN');
});

test('wrong scheme or empty token -> 401', async () => {
  for (const header of ['Basic abc123', 'Bearer', 'Bearer ', 'abc123', '']) {
    const { err } = await run({ header, payload: VALID });
    assert.equal(err.status, 401, `header "${header}"`);
  }
});

test('an invalid or expired token is passed to the error handler (which answers 401)', async () => {
  const jwtError = Object.assign(new Error('jwt expired'), { name: 'TokenExpiredError' });
  const { err, calls } = await run({ header: 'Bearer x', verifyError: jwtError });
  assert.equal(err, jwtError);
  assert.equal(calls.findAdminById.length, 0, 'must not touch the database for a bad token');
});

test('a tenant administrator token is refused with 403 and never reaches the database', async () => {
  for (const payload of [
    { sub: 'u9', role: 'admin', type: 'tenant' },
    { sub: 'u9', role: 'admin' },
    { sub: 'u9', role: 'super_admin' }, // right role but not issued by the platform
    { sub: 'u9', type: 'platform' }, // platform token without the super_admin role
    {},
  ]) {
    const { err, calls } = await run({ header: 'Bearer x', payload });
    assert.equal(err.status, 403, JSON.stringify(payload));
    assert.equal(err.code, 'NOT_SUPER_ADMIN');
    assert.equal(calls.findAdminById.length, 0);
  }
});

test('a deleted account cannot use an old token -> 401', async () => {
  const { err } = await run({ header: 'Bearer x', payload: VALID, admin: null });
  assert.equal(err.status, 401);
  assert.equal(err.code, 'ACCOUNT_NOT_FOUND');
});

test('pending and disabled accounts are refused with 403 even with a valid token', async () => {
  for (const status of ['pending', 'disabled']) {
    const { err, passed } = await run({ header: 'Bearer x', payload: VALID, admin: { ...ACTIVE_ADMIN, status } });
    assert.equal(passed, false);
    assert.equal(err.status, 403);
    assert.equal(err.code, 'ACCOUNT_INACTIVE');
  }
});
