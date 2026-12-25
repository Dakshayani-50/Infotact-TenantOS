import test from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';

// mailer.js reads the app config on import, so the required settings are set first.
process.env.JWT_SECRET ||= 'test-secret-test-secret-test-secret-123456';
process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/not_used_in_this_test';
const { createMailer, buildResetEmail } = await import('../src/services/mailer.js');

const LINK = 'http://localhost:5173/reset-password?token=' + 'a'.repeat(64);
const SMTP = { host: 'smtp.example.com', port: 587, user: 'u', pass: 'p', from: 'TenantOS <no-reply@tenantos.io>' };
const noSmtp = { host: '', port: 587, user: '', pass: '', from: SMTP.from };

test('the email contains the link, the expiry and the sender, as text and HTML', () => {
  const m = buildResetEmail({ name: 'Asha', link: LINK, from: SMTP.from });
  assert.equal(m.subject, 'Reset your TenantOS password');
  assert.equal(m.from, SMTP.from);
  assert.ok(m.text.includes(LINK));
  assert.ok(m.html.includes(`href="${LINK}"`));
  assert.match(m.text, /30 minutes/);
});

test('a name containing HTML is escaped in the HTML body', () => {
  const m = buildResetEmail({ name: '<img src=x onerror=alert(1)>', link: LINK, from: SMTP.from });
  assert.ok(!m.html.includes('<img'));
  assert.ok(m.html.includes('&lt;img'));
});

test('with SMTP configured the message is really built and handed to the transport', async () => {
  let used;
  const mailer = createMailer({
    smtp: SMTP,
    isProduction: true,
    createTransport: (opts) => { used = opts; return nodemailer.createTransport({ jsonTransport: true }); },
  });
  assert.equal(mailer.configured, true);
  assert.equal(used.host, 'smtp.example.com');
  assert.equal(used.secure, false);
  const sent = await mailer.sendResetEmail({ to: 'asha@tenantos.io', name: 'Asha', link: LINK });
  assert.deepEqual(sent, { sent: true });
});

test('port 465 uses a secure connection', () => {
  let used;
  createMailer({ smtp: { ...SMTP, port: 465 }, isProduction: false, createTransport: (o) => { used = o; return { sendMail: async () => {} }; } });
  assert.equal(used.secure, true);
});

test('the transport receives the recipient, subject and link', async () => {
  const calls = [];
  const mailer = createMailer({ smtp: SMTP, isProduction: false, createTransport: () => ({ sendMail: async (m) => calls.push(m) }) });
  await mailer.sendResetEmail({ to: 'asha@tenantos.io', name: 'Asha', link: LINK });
  assert.equal(calls[0].to, 'asha@tenantos.io');
  assert.ok(calls[0].text.includes(LINK));
});

test('an SMTP failure is thrown to the caller (the handler logs it)', async () => {
  const mailer = createMailer({ smtp: SMTP, isProduction: false, createTransport: () => ({ sendMail: async () => { throw new Error('connection refused'); } }) });
  await assert.rejects(() => mailer.sendResetEmail({ to: 'a@b.co', name: 'A', link: LINK }), /connection refused/);
});

test('development without SMTP prints the link in the terminal', async () => {
  const lines = [];
  const mailer = createMailer({ smtp: noSmtp, isProduction: false, log: { info: (m) => lines.push(m), warn: () => {} } });
  assert.equal(mailer.configured, false);
  assert.deepEqual(await mailer.sendResetEmail({ to: 'asha@tenantos.io', name: 'Asha', link: LINK }), { sent: false });
  assert.ok(lines[0].includes(LINK));
});

test('production without SMTP never prints the link', async () => {
  const out = [];
  const mailer = createMailer({ smtp: noSmtp, isProduction: true, log: { info: (m) => out.push(m), warn: (m) => out.push(m) } });
  await mailer.sendResetEmail({ to: 'asha@tenantos.io', name: 'Asha', link: LINK });
  assert.equal(out.length, 1);
  assert.ok(!out[0].includes(LINK) && !out[0].includes('token='));
});
