import test from 'node:test';
import assert from 'node:assert/strict';
import { createPasswordResetHandlers, FORGOT_MESSAGE, INVALID_RESET } from '../src/controllers/passwordResetHandlers.js';
import { createResetToken } from '../src/utils/resetToken.js';
import { sha256Hex } from '../src/utils/security.js';

const NOW = new Date('2026-12-25T10:00:00Z');
const ADMIN = { _id: 'a1', name: 'Asha Admin', email: 'asha@tenantos.io', status: 'active' };

// A tiny in-memory "database" that behaves like the real atomic update: a valid token works exactly once.
function setup({ admins = [ADMIN], mailFails = false, showDevLink = true, auditFails = false } = {}) {
  const state = { token: null, emails: [], audit: [], errors: [], savedPasswords: [] };
  const handlers = createPasswordResetHandlers({
    findActiveAdminByEmail: async (email) => admins.find((a) => a.email === email && a.status === 'active') || null,
    saveResetToken: async (admin, hash, expires) => { state.token = { admin, hash, expires }; },
    resetPasswordWithToken: async (hash, newHash, now) => {
      const t = state.token;
      if (!t || t.hash !== hash || t.expires <= now) return null;
      state.token = null; // consumed
      state.savedPasswords.push(newHash);
      return t.admin;
    },
    hashPassword: async (p) => `HASH:${p}`,
    sendResetEmail: (args) => { state.emails.push(args); return mailFails ? Promise.reject(new Error('smtp down')) : Promise.resolve(); },
    recordActivity: async (e) => { state.audit.push(e); if (auditFails) throw new Error('audit down'); },
    buildResetLink: (token) => `http://localhost:5173/reset-password?token=${token}`,
    showDevLink,
    now: () => NOW,
    logError: (...a) => state.errors.push(a),
  });
  return { handlers, state };
}

async function run(fn, body) {
  const out = {};
  let error;
  try { await fn({ body }, { status(s) { out.status = s; return this; }, json(b) { out.body = b; return this; } }); } catch (e) { error = e; }
  return { out, error };
}
const tokenFromLink = (link) => new URL(link).searchParams.get('token');

test('forgot: a known email gets a link by email, a stored HASH (not the token), and an audit entry', async () => {
  const { handlers, state } = setup();
  const { out } = await run(handlers.forgotPassword, { email: ' Asha@TenantOS.io ' });
  assert.equal(out.status, 200);
  assert.equal(out.body.data.message, FORGOT_MESSAGE);
  assert.equal(state.emails.length, 1);
  assert.equal(state.emails[0].to, 'asha@tenantos.io');
  const token = tokenFromLink(state.emails[0].link);
  assert.equal(state.token.hash, sha256Hex(token));
  assert.notEqual(state.token.hash, token);
  assert.equal(state.token.expires.getTime() - NOW.getTime(), 30 * 60 * 1000);
  assert.match(state.audit[0].description, /Password reset requested for Asha Admin/);
});

test('forgot: unknown, pending and disabled accounts get the SAME reply and nothing is created or sent', async () => {
  const admins = [ADMIN, { ...ADMIN, _id: 'a2', email: 'pending@x.io', status: 'pending' }, { ...ADMIN, _id: 'a3', email: 'off@x.io', status: 'disabled' }];
  const known = await run(setup({ admins }).handlers.forgotPassword, { email: 'asha@tenantos.io' });
  for (const email of ['nobody@x.io', 'pending@x.io', 'off@x.io']) {
    const { handlers, state } = setup({ admins });
    const { out } = await run(handlers.forgotPassword, { email });
    assert.equal(out.status, 200);
    assert.equal(out.body.data.message, FORGOT_MESSAGE);
    assert.equal(out.body.data.devResetLink, undefined);
    assert.equal(state.emails.length, 0);
    assert.equal(state.token, null);
    assert.equal(state.audit.length, 0);
  }
  assert.equal(known.out.body.data.message, FORGOT_MESSAGE);
});

test('forgot: an invalid email is a 422', async () => {
  for (const email of ['', 'nope', undefined, { $ne: '' }, ['a@b.co']]) {
    const { error } = await run(setup().handlers.forgotPassword, { email });
    assert.equal(error.status, 422, JSON.stringify(email));
    assert.ok(error.errors.email);
  }
});

test('forgot: the dev link is returned only when showDevLink is on', async () => {
  const on = await run(setup({ showDevLink: true }).handlers.forgotPassword, { email: 'asha@tenantos.io' });
  assert.match(on.out.body.data.devResetLink, /reset-password\?token=[a-f0-9]{64}$/);
  const off = await run(setup({ showDevLink: false }).handlers.forgotPassword, { email: 'asha@tenantos.io' });
  assert.equal(off.out.body.data.devResetLink, undefined);
});

test('forgot: a mail failure is logged and does not change the reply (no way to tell known from unknown)', async () => {
  const { handlers, state } = setup({ mailFails: true });
  const { out, error } = await run(handlers.forgotPassword, { email: 'asha@tenantos.io' });
  assert.equal(error, undefined);
  assert.equal(out.body.data.message, FORGOT_MESSAGE);
  await new Promise((r) => setImmediate(r));
  assert.equal(state.errors.length, 1);
});

test('forgot: asking again replaces the earlier link, so only the newest works', async () => {
  const { handlers, state } = setup();
  await run(handlers.forgotPassword, { email: 'asha@tenantos.io' });
  const first = tokenFromLink(state.emails[0].link);
  await run(handlers.forgotPassword, { email: 'asha@tenantos.io' });
  const second = tokenFromLink(state.emails[1].link);
  assert.notEqual(first, second);
  const old = await run(handlers.resetPassword, { token: first, password: 'NewPass123' });
  assert.equal(old.error.status, 400);
  const fresh = await run(handlers.resetPassword, { token: second, password: 'NewPass123' });
  assert.equal(fresh.out.status, 200);
});

test('reset: the emailed token sets the new password (hashed) and works exactly once', async () => {
  const { handlers, state } = setup();
  await run(handlers.forgotPassword, { email: 'asha@tenantos.io' });
  const token = tokenFromLink(state.emails[0].link);

  const first = await run(handlers.resetPassword, { token, password: 'NewPass123' });
  assert.equal(first.out.status, 200);
  assert.deepEqual(state.savedPasswords, ['HASH:NewPass123']);
  assert.ok(!JSON.stringify(state.audit).includes('NewPass123'));

  const again = await run(handlers.resetPassword, { token, password: 'Another456' });
  assert.equal(again.error.status, 400);
  assert.equal(again.error.message, INVALID_RESET);
  assert.equal(state.savedPasswords.length, 1);
});

test('reset: an expired link is refused', async () => {
  const { handlers, state } = setup();
  const t = createResetToken(new Date(NOW.getTime() - 31 * 60 * 1000)); // issued 31 minutes ago
  state.token = { admin: ADMIN, hash: t.hash, expires: t.expires };
  const { error } = await run(handlers.resetPassword, { token: t.token, password: 'NewPass123' });
  assert.equal(error.status, 400);
  assert.equal(error.code, 'INVALID_RESET_TOKEN');
});

test('reset: a weak password is a 422 and does NOT use up the link', async () => {
  const { handlers, state } = setup();
  await run(handlers.forgotPassword, { email: 'asha@tenantos.io' });
  const token = tokenFromLink(state.emails[0].link);
  for (const password of ['short1', 'onlyletters', '12345678', undefined, ['NewPass123']]) {
    const { error } = await run(handlers.resetPassword, { token, password });
    assert.equal(error.status, 422, JSON.stringify(password));
    assert.ok(error.errors.password);
  }
  const ok = await run(handlers.resetPassword, { token, password: 'NewPass123' });
  assert.equal(ok.out.status, 200); // still valid after the failed attempts
});

test('reset: wrong, malformed or non-string tokens are a 400 and never reach the data layer', async () => {
  for (const token of ['', 'abc', 'a'.repeat(64), undefined, { $ne: '' }, ['a'.repeat(64)]]) {
    const { handlers, state } = setup();
    const { error } = await run(handlers.resetPassword, { token, password: 'NewPass123' });
    assert.equal(error.status, 400, JSON.stringify(token));
    assert.equal(state.savedPasswords.length, 0);
  }
});

test('an audit failure never breaks the reset', async () => {
  const { handlers, state } = setup({ auditFails: true });
  await run(handlers.forgotPassword, { email: 'asha@tenantos.io' });
  const { out, error } = await run(handlers.resetPassword, { token: tokenFromLink(state.emails[0].link), password: 'NewPass123' });
  assert.equal(error, undefined);
  assert.equal(out.status, 200);
});
