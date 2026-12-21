import crypto from 'node:crypto';

const b64url = (input) => Buffer.from(input).toString('base64url');

// Builds a JWT by hand so the smoke test can ATTACK the server with tokens a real client would never send.
//   forgeToken({ secret, payload })              -> a correctly signed HS256 token
//   forgeToken({ secret, payload, alg: 'none' }) -> an unsigned token (the classic "alg none" attack)
export function forgeToken({ secret, payload, alg = 'HS256' }) {
  const header = b64url(JSON.stringify({ alg, typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = b64url(JSON.stringify({ iat: now, exp: now + 600, iss: 'tenantos-module4', aud: 'tenantos-platform', ...payload }));
  const signature = alg === 'none' ? '' : crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}
