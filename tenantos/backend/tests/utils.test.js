import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanString, escapeRegex, isEmail, oneOf, parseIsoDate, passwordProblem } from '../src/utils/validators.js';
import { buildMeta, parsePagination } from '../src/utils/pagination.js';
import { buildMonthBuckets, fillSeries, rangeToMonths } from '../src/utils/months.js';
import { parseCookies, randomToken, safeEqual, sha256Hex } from '../src/utils/security.js';

test('isEmail accepts normal emails and rejects bad ones', () => {
  assert.equal(isEmail('admin@tenantos.io'), true);
  assert.equal(isEmail('  admin@tenantos.io  '), true);
  for (const bad of ['', 'admin', 'a@b', 'a b@c.com', null, undefined, 42, { $ne: '' }]) assert.equal(isEmail(bad), false);
  assert.equal(isEmail(`${'a'.repeat(250)}@x.io`), false); // longer than 254
});

test('passwordProblem enforces the password policy', () => {
  assert.equal(passwordProblem('Admin@123'), null);
  assert.match(passwordProblem('short1'), /at least 8/);
  assert.match(passwordProblem('onlyletters'), /letter and one number/);
  assert.match(passwordProblem('12345678'), /letter and one number/);
  assert.match(passwordProblem('a1'.repeat(40)), /72/);
  assert.match(passwordProblem(undefined), /at least 8/);
});

test('cleanString only ever returns a string (blocks NoSQL operator injection)', () => {
  assert.equal(cleanString('  hello  '), 'hello');
  assert.equal(cleanString({ $ne: '' }), '');
  assert.equal(cleanString(['a']), '');
  assert.equal(cleanString(undefined), '');
  assert.equal(cleanString('x'.repeat(500), { max: 10 }), 'xxxxxxxxxx');
});

test('escapeRegex neutralises regex characters so search cannot be abused', () => {
  const evil = '.*(a+)+$';
  assert.equal(new RegExp(escapeRegex(evil)).test('anything'), false);
  assert.equal(new RegExp(escapeRegex(evil)).test(evil), true);
});

test('parseIsoDate accepts real YYYY-MM-DD dates only', () => {
  assert.equal(parseIsoDate('2026-12-13').toISOString(), '2026-12-13T00:00:00.000Z');
  for (const bad of ['2026-02-30', '2026-13-01', '13-12-2026', '2026-12-13T10:00:00Z', '', null, 20261213]) assert.equal(parseIsoDate(bad), null);
});

test('oneOf falls back for values outside the allowed list', () => {
  assert.equal(oneOf('active', ['active', 'suspended']), 'active');
  assert.equal(oneOf('hacked', ['active', 'suspended']), '');
  assert.equal(oneOf('hacked', ['active'], 'active'), 'active');
});

test('parsePagination applies defaults and limits', () => {
  assert.deepEqual(parsePagination({}), { page: 1, limit: 10, skip: 0 });
  assert.deepEqual(parsePagination({ page: '3', limit: '20' }), { page: 3, limit: 20, skip: 40 });
  assert.equal(parsePagination({ limit: '100000' }).limit, 100); // capped
  assert.equal(parsePagination({ page: '-5' }).page, 1);
  assert.equal(parsePagination({ page: 'abc', limit: 'xyz' }).limit, 10);
});

test('buildMeta calculates total pages (never fewer than 1)', () => {
  assert.deepEqual(buildMeta(1, 10, 25), { page: 1, limit: 10, total: 25, totalPages: 3 });
  assert.equal(buildMeta(1, 10, 0).totalPages, 1);
});

test('buildMonthBuckets covers every month, including across a year end', () => {
  const buckets = buildMonthBuckets(new Date('2025-11-15T00:00:00Z'), new Date('2026-02-03T00:00:00Z'));
  assert.deepEqual(buckets.map((b) => b.key), ['2025-11', '2025-12', '2026-01', '2026-02']);
  assert.equal(buckets[1].month, 'Dec 25');
  assert.equal(buckets[0].end.getTime(), buckets[1].start.getTime()); // no gaps
});

test('fillSeries fills empty months with 0 and keeps a true running total', () => {
  const buckets = buildMonthBuckets(new Date('2026-01-01T00:00:00Z'), new Date('2026-04-01T00:00:00Z'));
  const series = fillSeries(buckets, { '2026-01': 2, '2026-03': 5 }, 10);
  assert.deepEqual(series.map((s) => s.count), [2, 0, 5, 0]);
  assert.deepEqual(series.map((s) => s.cumulative), [12, 12, 17, 17]);
});

test('rangeToMonths maps the dashboard filter and defaults to 12', () => {
  assert.equal(rangeToMonths('3m'), 3);
  assert.equal(rangeToMonths('6m'), 6);
  assert.equal(rangeToMonths('whatever'), 12);
});

test('sha256Hex matches the official test vector', () => {
  assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('randomToken is long and unique', () => {
  const a = randomToken();
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, randomToken());
});

test('safeEqual compares strings correctly', () => {
  assert.equal(safeEqual('abc', 'abc'), true);
  assert.equal(safeEqual('abc', 'abd'), false);
  assert.equal(safeEqual('abc', 'abcd'), false);
});

test('parseCookies reads a Cookie header', () => {
  assert.deepEqual(parseCookies('a=1; b=hello%20world;  c=3'), { a: '1', b: 'hello world', c: '3' });
  assert.deepEqual(parseCookies(''), {});
  assert.deepEqual(parseCookies(undefined), {});
});
