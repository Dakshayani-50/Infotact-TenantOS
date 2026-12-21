// Smoke test: talks to a RUNNING server over HTTP, like a real client (and like an attacker).
//
//   1. Start the API:           npm run dev
//   2. Create an admin:         npm run create-admin -- --name "Test Admin" --email test@example.com
//   3. In a second terminal (PowerShell):
//        $env:SMOKE_EMAIL = "test@example.com"; $env:SMOKE_PASSWORD = "your-password"; npm run smoke
//
// Optional: $env:BASE_URL = "http://localhost:5000"
// It does NOT trigger the sign-in rate limit (only 3 login attempts are made).
import 'dotenv/config';
import { forgeToken } from './jwtForge.mjs';

const BASE = (process.env.BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const { SMOKE_EMAIL, SMOKE_PASSWORD, JWT_SECRET } = process.env;

let failed = 0;
const check = (name, pass, detail = '') => {
  if (!pass) failed += 1;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try { json = await res.json(); } catch { /* not JSON */ }
  return { status: res.status, json };
}

if (!SMOKE_EMAIL || !SMOKE_PASSWORD) {
  console.error('Set SMOKE_EMAIL and SMOKE_PASSWORD first (see the comment at the top of this file).');
  process.exit(1);
}

try {
  let r = await call('GET', '/health');
  check('health check responds', r.status === 200 && r.json?.data?.status === 'ok', `database: ${r.json?.data?.database}`);

  r = await call('GET', '/api/nope');
  check('unknown route returns JSON 404', r.status === 404 && r.json?.success === false);

  // ---- the gate must refuse everything below ----
  r = await call('GET', '/api/super-admin/ping');
  check('no token -> 401', r.status === 401, r.json?.code);

  r = await call('GET', '/api/super-admin/ping', { token: 'garbage.token.value' });
  check('garbage token -> 401', r.status === 401);

  r = await call('GET', '/api/super-admin/ping', { token: forgeToken({ secret: 'not-the-real-secret', payload: { sub: '000000000000000000000000', role: 'super_admin', type: 'platform' } }) });
  check('token signed with the wrong secret -> 401', r.status === 401);

  r = await call('GET', '/api/super-admin/ping', { token: forgeToken({ secret: 'irrelevant', alg: 'none', payload: { sub: '000000000000000000000000', role: 'super_admin', type: 'platform' } }) });
  check('unsigned "alg none" token -> 401', r.status === 401);

  if (JWT_SECRET) {
    r = await call('GET', '/api/super-admin/ping', { token: forgeToken({ secret: JWT_SECRET, payload: { sub: '000000000000000000000000', role: 'admin', type: 'tenant' } }) });
    check('genuinely signed TENANT admin token -> 403', r.status === 403 && r.json?.code === 'NOT_SUPER_ADMIN', `status ${r.status}`);

    r = await call('GET', '/api/super-admin/ping', { token: forgeToken({ secret: JWT_SECRET, payload: { sub: '000000000000000000000000', role: 'super_admin', type: 'platform' } }) });
    check('valid signature but account does not exist -> 401', r.status === 401, r.json?.code);
  } else {
    console.log('SKIP  tenant-token tests (JWT_SECRET not found in backend/.env)');
  }

  // ---- login ----
  r = await call('POST', '/api/auth/super-admin/login', { body: { email: 'bad', password: '' } });
  check('login with invalid input -> 422', r.status === 422 && r.json?.errors?.email);

  r = await call('POST', '/api/auth/super-admin/login', { body: { email: SMOKE_EMAIL, password: `${SMOKE_PASSWORD}-wrong` } });
  check('login with wrong password -> 401', r.status === 401, r.json?.message);

  r = await call('POST', '/api/auth/super-admin/login', { body: { email: SMOKE_EMAIL, password: SMOKE_PASSWORD } });
  const token = r.json?.data?.token;
  check('login with correct credentials -> 200 and a token', r.status === 200 && typeof token === 'string');
  check('login response contains no password data', !JSON.stringify(r.json || {}).toLowerCase().includes('hash'));

  if (token) {
    r = await call('GET', '/api/auth/me', { token });
    check('GET /api/auth/me with token -> 200', r.status === 200 && r.json?.data?.user?.email === SMOKE_EMAIL.toLowerCase());

    r = await call('GET', '/api/super-admin/ping', { token });
    check('GET /api/super-admin/ping with token -> 200', r.status === 200 && r.json?.data?.message?.includes('granted'));
  }
} catch (err) {
  console.error(`\nCould not reach ${BASE}: ${err.message}\nIs the server running (npm run dev)?`);
  process.exit(1);
}

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
