import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { forgeToken } from './smoke/jwtForge.mjs';

const decode = (part) => JSON.parse(Buffer.from(part, 'base64url').toString());

test('forged HS256 token has the right shape and a valid signature', () => {
  const token = forgeToken({ secret: 's3cret', payload: { sub: 'abc', role: 'admin', type: 'tenant' } });
  const [h, p, s] = token.split('.');
  assert.deepEqual(decode(h), { alg: 'HS256', typ: 'JWT' });
  const body = decode(p);
  assert.equal(body.sub, 'abc');
  assert.equal(body.iss, 'tenantos-module4');
  assert.equal(body.aud, 'tenantos-platform');
  assert.ok(body.exp > body.iat);
  const expected = crypto.createHmac('sha256', 's3cret').update(`${h}.${p}`).digest('base64url');
  assert.equal(s, expected);
});

test('a token signed with a different secret has a different signature', () => {
  const a = forgeToken({ secret: 'one', payload: { sub: 'x' } }).split('.')[2];
  const b = forgeToken({ secret: 'two', payload: { sub: 'x' } }).split('.')[2];
  assert.notEqual(a, b);
});

test('alg "none" tokens carry no signature', () => {
  const token = forgeToken({ secret: 'x', payload: { sub: 'x' }, alg: 'none' });
  const [h, , s] = token.split('.');
  assert.equal(decode(h).alg, 'none');
  assert.equal(s, '');
});
