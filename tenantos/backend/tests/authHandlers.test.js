import test from 'node:test';
import assert from 'node:assert/strict';
import { INVALID_LOGIN, createAuthHandlers } from '../src/controllers/authHandlers.js';

const DUMMY = 'DUMMY_HASH';

function makeAdmin(overrides = {}) {
  return { _id: 'a1', name: 'Admin', email: 'admin@tenantos.io', phone: '', status: 'active', passwordHash: 'HASH:Admin@123', ...overrides };
}

// Fakes: the "hash" of a password is just "HASH:" + password, so comparing is easy to reason about.
function setup({ admin = makeAdmin(), recordLoginFails = false } = {}) {
  const calls = { compare: [], markLogin: 0, recordLogin: 0, signed: 0 };
  const handlers = createAuthHandlers({
    findAdminByEmail: async (email) => (admin && email === admin.email ? admin : null),
    comparePassword: async (plain, hash) => { calls.compare.push(hash); return hash === `HASH:${plain}`; },
    dummyHash: DUMMY,
    signAccessToken: () => { calls.signed += 1; return 'signed.jwt.token'; },
    markLogin: async () => { calls.markLogin += 1; },
    recordLogin: async () => { calls.recordLogin += 1; if (recordLoginFails) throw new Error('audit down'); },
  });
  return { handlers, calls };
}

async function login(handlers, body) {
  const out = {};
  const res = { status(s) { out.status = s; return this; }, json(b) { out.body = b; return this; } };
  let error;
  await handlers.login({ body }, res, (e) => { error = e; });
  return { out, error };
}

test('correct credentials return a token and the user, with no password data', async () => {
  const { handlers, calls } = setup();
  const { out, error } = await login(handlers, { email: 'Admin@Tenantos.io ', password: 'Admin@123' }); // case and spaces are tolerated
  assert.equal(error, undefined);
  assert.equal(out.status, 200);
  assert.equal(out.body.success, true);
  assert.equal(out.body.data.token, 'signed.jwt.token');
  assert.deepEqual(out.body.data.user, { id: 'a1', name: 'Admin', email: 'admin@tenantos.io', phone: '', role: 'super_admin' });
  assert.ok(!JSON.stringify(out.body).includes('HASH'), 'password hash must never be returned');
  assert.equal(calls.markLogin, 1);
  assert.equal(calls.recordLogin, 1);
});

test('wrong password and unknown email give the SAME 401 message (no account probing)', async () => {
  const wrongPassword = await login(setup().handlers, { email: 'admin@tenantos.io', password: 'nope-1234' });
  const unknownEmail = await login(setup().handlers, { email: 'nobody@tenantos.io', password: 'Admin@123' });
  for (const { error } of [wrongPassword, unknownEmail]) {
    assert.equal(error.status, 401);
    assert.equal(error.message, INVALID_LOGIN);
  }
});

test('a password check always runs, even for an unknown email (equal response time)', async () => {
  const { handlers, calls } = setup();
  await login(handlers, { email: 'nobody@tenantos.io', password: 'Admin@123' });
  assert.deepEqual(calls.compare, [DUMMY]);
});

test('an account with no password (Google/Microsoft only) cannot sign in with a password', async () => {
  const { handlers } = setup({ admin: makeAdmin({ passwordHash: undefined }) });
  const { error } = await login(handlers, { email: 'admin@tenantos.io', password: 'anything1' });
  assert.equal(error.status, 401);
});

test('validation: bad email, missing password, and non-string input are rejected with 422', async () => {
  const { handlers } = setup();
  let r = await login(handlers, { email: 'not-an-email', password: '' });
  assert.equal(r.error.status, 422);
  assert.deepEqual(Object.keys(r.error.errors).sort(), ['email', 'password']);

  r = await login(handlers, { email: { $ne: '' }, password: { $ne: '' } }); // NoSQL injection attempt
  assert.equal(r.error.status, 422);

  r = await login(handlers, undefined);
  assert.equal(r.error.status, 422);
});

test('pending accounts are refused only after the password is proven correct', async () => {
  const pending = setup({ admin: makeAdmin({ status: 'pending' }) });
  const right = await login(pending.handlers, { email: 'admin@tenantos.io', password: 'Admin@123' });
  assert.equal(right.error.status, 403);
  assert.equal(right.error.code, 'PENDING_APPROVAL');

  const wrong = await login(setup({ admin: makeAdmin({ status: 'pending' }) }).handlers, { email: 'admin@tenantos.io', password: 'wrong-pass1' });
  assert.equal(wrong.error.status, 401, 'a stranger must not learn the account is pending');
});

test('disabled accounts are refused and no token is issued', async () => {
  const { handlers, calls } = setup({ admin: makeAdmin({ status: 'disabled' }) });
  const { error } = await login(handlers, { email: 'admin@tenantos.io', password: 'Admin@123' });
  assert.equal(error.status, 403);
  assert.equal(error.code, 'ACCOUNT_DISABLED');
  assert.equal(calls.signed, 0);
  assert.equal(calls.markLogin, 0);
});

test('a failing audit write does not block sign-in', async () => {
  const original = console.error;
  console.error = () => {};
  try {
    const { handlers } = setup({ recordLoginFails: true });
    const { out, error } = await login(handlers, { email: 'admin@tenantos.io', password: 'Admin@123' });
    assert.equal(error, undefined);
    assert.equal(out.body.success, true);
  } finally {
    console.error = original;
  }
});

test('me returns the current admin without sensitive fields', () => {
  const { handlers } = setup();
  const out = {};
  const res = { status(s) { out.status = s; return this; }, json(b) { out.body = b; return this; } };
  handlers.me({ admin: makeAdmin({ resetTokenHash: 'secret' }) }, res);
  assert.equal(out.body.data.user.email, 'admin@tenantos.io');
  assert.ok(!JSON.stringify(out.body).includes('secret'));
  assert.ok(!JSON.stringify(out.body).includes('HASH'));
});
