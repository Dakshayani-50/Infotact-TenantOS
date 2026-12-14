import test from 'node:test';
import assert from 'node:assert/strict';
import { adminActor, adminDto, logDto, orgDto, userDto } from '../src/utils/dto.js';

const date = new Date('2026-03-01T10:00:00Z');

test('orgDto exposes the readable ID and the calculated user count', () => {
  const dto = orgDto({ _id: 'abc123', orgCode: 'ORG-1001', name: 'Acme', subdomain: 'acme', status: 'active', registeredAt: date, usersCount: 8 });
  assert.deepEqual(dto, { id: 'ORG-1001', name: 'Acme', subdomain: 'acme', status: 'active', registeredAt: date, tenantDb: null, usersCount: 8 });
});

test('orgDto falls back to the database _id for organizations created by other modules', () => {
  assert.equal(orgDto({ _id: 'abc123', name: 'X', subdomain: 'x', status: 'pending' }).id, 'abc123');
  assert.equal(orgDto({ _id: 'abc123', name: 'X', subdomain: 'x', status: 'pending' }).usersCount, 0);
});

test('orgDto does not leak internal fields', () => {
  const dto = orgDto({ _id: '1', name: 'X', subdomain: 'x', status: 'active', statusChangedBy: 'secret-admin-id', __v: 3 });
  assert.equal('statusChangedBy' in dto, false);
  assert.equal('__v' in dto, false);
  assert.equal('_id' in dto, false);
});

test('userDto links the user to its organization by readable ID and name', () => {
  const dto = userDto({ userCode: 'USR-2001', name: 'Priya', email: 'p@acme.com', role: 'manager', status: 'active', createdAt: date }, { orgCode: 'ORG-1001', name: 'Acme' });
  assert.equal(dto.id, 'USR-2001');
  assert.equal(dto.organizationId, 'ORG-1001');
  assert.equal(dto.organizationName, 'Acme');
  assert.equal(dto.role, 'manager');
});

test('userDto copes with a missing organization', () => {
  const dto = userDto({ _id: 'u1', name: 'N', email: 'n@x.io', role: 'viewer', status: 'active' }, undefined);
  assert.equal(dto.organizationId, null);
  assert.equal(dto.organizationName, 'Unknown');
});

test('logDto builds organization and user objects only when they exist', () => {
  const withBoth = logDto({ logCode: 'LOG-5001', action: 'organization_suspended', description: 'd', organizationName: 'Acme', organizationCode: 'ORG-1001', actorId: 'a1', actorName: 'Admin', createdAt: date });
  assert.deepEqual(withBoth.organization, { id: 'ORG-1001', name: 'Acme' });
  assert.deepEqual(withBoth.user, { id: 'a1', name: 'Admin' });

  const platformEvent = logDto({ logCode: 'LOG-5002', action: 'login', description: 'd', createdAt: date });
  assert.equal(platformEvent.organization, null);
  assert.equal(platformEvent.user, null);
});

test('adminDto never exposes password hashes or reset tokens', () => {
  const dto = adminDto({
    _id: 'a1', name: 'Admin', email: 'admin@tenantos.io', phone: '',
    passwordHash: '$2a$12$secret', resetTokenHash: 'deadbeef', resetTokenExpires: date, status: 'active',
  });
  assert.deepEqual(dto, { id: 'a1', name: 'Admin', email: 'admin@tenantos.io', phone: '', role: 'super_admin' });
  assert.ok(!JSON.stringify(dto).includes('secret'));
});

test('adminActor describes who performed an audited action', () => {
  assert.deepEqual(adminActor({ _id: 'a1', name: 'Admin' }), { id: 'a1', name: 'Admin', type: 'platform_admin' });
});
