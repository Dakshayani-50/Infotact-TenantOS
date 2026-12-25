import test from 'node:test';
import assert from 'node:assert/strict';
import { createResetToken, isValidResetTokenFormat, RESET_TTL_MS } from '../src/utils/resetToken.js';
import { sha256Hex } from '../src/utils/security.js';

test('a token is 64 hex characters, its stored value is the SHA-256 hash, and it expires in 30 minutes', () => {
  const now = new Date('2026-12-25T10:00:00Z');
  const { token, hash, expires } = createResetToken(now);
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.equal(hash, sha256Hex(token));
  assert.notEqual(hash, token); // the raw token is never what gets stored
  assert.equal(expires.getTime() - now.getTime(), RESET_TTL_MS);
  assert.equal(RESET_TTL_MS, 30 * 60 * 1000);
});

test('tokens are unique', () => {
  const seen = new Set(Array.from({ length: 50 }, () => createResetToken().token));
  assert.equal(seen.size, 50);
});

test('format check accepts real tokens only', () => {
  assert.ok(isValidResetTokenFormat(createResetToken().token));
  for (const bad of ['', 'abc', 'g'.repeat(64), 'A'.repeat(64), 'a'.repeat(63), 'a'.repeat(65), null, undefined, 42, { $ne: '' }, ['a'.repeat(64)]]) {
    assert.equal(isValidResetTokenFormat(bad), false, JSON.stringify(bad));
  }
});
