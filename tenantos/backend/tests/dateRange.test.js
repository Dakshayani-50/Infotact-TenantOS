import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRange, MAX_BUCKETS } from '../src/utils/dateRange.js';

const NOW = new Date('2026-12-21T10:00:00Z');

test('default is the last 12 months including this one', () => {
  const r = resolveRange({}, NOW);
  assert.equal(r.key, '12m');
  assert.equal(r.buckets.length, 12);
  assert.equal(r.from.toISOString(), '2026-01-01T00:00:00.000Z');
  assert.equal(r.to, NOW);
});

test('presets 3m and 6m; unknown values fall back to 12m', () => {
  assert.equal(resolveRange({ range: '3m' }, NOW).buckets.length, 3);
  assert.equal(resolveRange({ range: '6m' }, NOW).key, '6m');
  assert.equal(resolveRange({ range: 'forever' }, NOW).key, '12m');
  assert.equal(resolveRange({ range: { $ne: 1 } }, NOW).key, '12m');
});

test('custom range is exact, inclusive of the end day, and bucketed by month', () => {
  const r = resolveRange({ from: '2026-10-15', to: '2026-12-02' }, NOW);
  assert.equal(r.key, 'custom');
  assert.equal(r.from.toISOString(), '2026-10-15T00:00:00.000Z');
  assert.equal(r.to.toISOString(), '2026-12-02T23:59:59.999Z');
  assert.deepEqual(r.buckets.map((b) => b.key), ['2026-10', '2026-11', '2026-12']);
});

test('invalid, partial or reversed custom ranges are 422', () => {
  assert.throws(() => resolveRange({ from: '2026-10-15' }, NOW), (e) => e.status === 422 && Boolean(e.errors.to));
  assert.throws(() => resolveRange({ from: 'x', to: 'y' }, NOW), (e) => e.status === 422 && Boolean(e.errors.from && e.errors.to));
  assert.throws(() => resolveRange({ from: '2026-12-02', to: '2026-10-15' }, NOW), (e) => e.status === 422);
});

test('a range wider than 36 months is refused', () => {
  assert.equal(MAX_BUCKETS, 36);
  assert.throws(() => resolveRange({ from: '2020-01-01', to: '2026-12-01' }, NOW), (e) => e.status === 422);
  assert.doesNotThrow(() => resolveRange({ from: '2024-01-01', to: '2026-12-01' }, NOW));
});
