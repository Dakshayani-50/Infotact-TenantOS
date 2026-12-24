import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedData, SEED_SUBDOMAINS } from '../src/scripts/seedData.js';

const NOW = new Date('2026-12-21T10:00:00Z');
const data = buildSeedData(NOW);

test('10 organizations and 48 users, all three organization statuses and all three roles present', () => {
  assert.equal(data.organizations.length, 10);
  assert.equal(data.users.length, 48);
  assert.deepEqual([...new Set(data.organizations.map((o) => o.status))].sort(), ['active', 'pending', 'suspended']);
  assert.deepEqual([...new Set(data.users.map((u) => u.role))].sort(), ['admin', 'manager', 'viewer']);
  assert.ok(data.users.some((u) => u.status === 'inactive') && data.users.some((u) => u.status === 'active'));
});

test('subdomains are unique, valid, and exported for the reset step', () => {
  const subs = data.organizations.map((o) => o.subdomain);
  assert.equal(new Set(subs).size, 10);
  assert.deepEqual(subs, SEED_SUBDOMAINS);
  for (const s of subs) assert.match(s, /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/);
});

test('emails are unique and no user is dated before their organization or in the future', () => {
  assert.equal(new Set(data.users.map((u) => u.email)).size, 48);
  for (const u of data.users) {
    const org = data.organizations[u.orgIndex];
    assert.ok(u.createdAt >= org.registeredAt, `${u.email} predates ${org.name}`);
    assert.ok(u.createdAt <= NOW, `${u.email} is in the future`);
  }
});

test('organizations are spread over the last 12 months, none in the future', () => {
  for (const o of data.organizations) {
    assert.ok(o.registeredAt <= NOW);
    assert.ok(NOW - o.registeredAt < 366 * 24 * 60 * 60 * 1000);
  }
});

test('every organization has an admin when it has users; pending ones have none yet', () => {
  data.organizations.forEach((o, i) => {
    const mine = data.users.filter((u) => u.orgIndex === i);
    if (o.status === 'pending') assert.equal(mine.length, 0);
    else assert.equal(mine[0].role, 'admin');
  });
});

test('suspended organizations have a suspension in the audit trail and their users are inactive', () => {
  data.organizations.forEach((o, i) => {
    if (o.status !== 'suspended') return;
    assert.ok(data.logs.some((l) => l.orgIndex === i && l.action === 'organization_suspended'));
    assert.ok(data.users.filter((u) => u.orgIndex === i).every((u) => u.status === 'inactive'));
  });
});

test('logs are oldest first, valid, never in the future, and only use known actions', () => {
  const actions = new Set(['organization_created', 'organization_activated', 'organization_suspended', 'user_registered']);
  for (let i = 1; i < data.logs.length; i += 1) assert.ok(data.logs[i - 1].createdAt <= data.logs[i].createdAt);
  for (const l of data.logs) {
    assert.ok(actions.has(l.action));
    assert.ok(l.createdAt <= NOW);
    assert.ok(data.organizations[l.orgIndex]);
  }
  assert.equal(data.logs.filter((l) => l.action === 'organization_created').length, 10);
});

test('same "now" always gives identical data', () => {
  assert.deepEqual(buildSeedData(NOW), data);
});
