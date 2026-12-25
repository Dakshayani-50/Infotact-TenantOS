import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { adaptDashboard, adaptUsers, adaptAnalytics, toOrganizationParams, toUserParams, toProfileBody, toPlatformConfigBody, clean } from '../src/services/adapters.js';

// The fixtures are real output captured from the backend handlers (backend/src/controllers/*Handlers.js).
const fx = (name) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
const hasKeys = (obj, keys, label) => { for (const k of keys) assert.ok(k in obj, `${label} is missing "${k}"`); };

test('dashboard: every field the Dashboard page reads is present', () => {
  const { data } = adaptDashboard(fx('dashboard'));
  hasKeys(data.stats, ['totalOrganizations', 'totalUsers', 'activeOrganizations', 'suspendedOrganizations', 'pendingOrganizations', 'newOrganizationsInRange', 'newUsersInRange'], 'stats');
  hasKeys(data, ['organizationGrowth', 'userGrowth', 'statusDistribution', 'usersByOrganization', 'recentOrganizations', 'recentActivities'], 'dashboard');
  hasKeys(data.organizationGrowth[0], ['month', 'count', 'cumulative'], 'growth point');
  hasKeys(data.recentOrganizations[0], ['id', 'name', 'subdomain', 'status', 'registeredAt', 'usersCount'], 'recent organization');
  hasKeys(data.recentActivities[0], ['id', 'action', 'description', 'createdAt'], 'recent activity');
});

test('dashboard: values are renamed correctly and the user chart gets {name, users}', () => {
  const { data } = adaptDashboard(fx('dashboard'));
  assert.equal(data.stats.totalOrganizations, 10);
  assert.equal(data.stats.newOrganizationsInRange, 2);
  assert.equal(data.stats.newUsersInRange, 5);
  assert.deepEqual(data.usersByOrganization[0], { name: 'Northwind Traders', users: 12 });
  assert.equal(data.recentOrganizations[0].id, 'ORG-1001');
});

test('dashboard: the chart list is capped at 8 organizations', () => {
  const res = fx('dashboard');
  res.data.usersPerOrganization = Array.from({ length: 10 }, (_, i) => ({ id: `ORG-${i}`, name: `Org ${i}`, users: 10 - i }));
  assert.equal(adaptDashboard(res).data.usersByOrganization.length, 8);
});

test('organizations: list and details already match what the pages read', () => {
  const list = fx('organizations');
  hasKeys(list.data[0], ['id', 'name', 'subdomain', 'status', 'registeredAt', 'usersCount', 'tenantDb'], 'organization row');
  hasKeys(list.meta, ['page', 'limit', 'total', 'totalPages'], 'pagination');
  const d = fx('orgDetails').data;
  hasKeys(d, ['roleBreakdown', 'recentUsers', 'recentActivities', 'usersCount', 'tenantDb'], 'organization details');
  hasKeys(d.roleBreakdown, ['admin', 'manager', 'viewer'], 'role breakdown');
  hasKeys(d.recentUsers[0], ['id', 'name', 'email', 'role'], 'recent user');
});

test('organizations: sortBy is sent as sort and empty filters are dropped', () => {
  assert.deepEqual(toOrganizationParams({ page: 2, limit: 10, search: '', status: 'active', sortBy: 'name', order: 'asc' }), { page: 2, limit: 10, status: 'active', sort: 'name', order: 'asc' });
  assert.deepEqual(toOrganizationParams(), {});
});

test('users: three responses are joined into the one shape the Users page reads', () => {
  const res = adaptUsers(fx('usersList'), fx('usersStats'), { data: [{ id: 'ORG-1001', name: 'Northwind Traders', subdomain: 'x' }] });
  const d = res.data;
  hasKeys(d, ['summary', 'roleDistribution', 'usersByOrganization', 'monthlyNewUsers', 'organizations', 'users'], 'users data');
  hasKeys(d.summary, ['totalUsers', 'admins', 'managers', 'viewers', 'newUsersLast30Days'], 'summary');
  assert.deepEqual(d.summary, { totalUsers: 48, admins: 10, managers: 12, viewers: 26, newUsersLast30Days: 6 });
  assert.deepEqual(d.organizations, [{ id: 'ORG-1001', name: 'Northwind Traders' }]);
  hasKeys(d.usersByOrganization[0], ['name', 'admin', 'manager', 'viewer', 'total'], 'users by organization');
  hasKeys(d.users[0], ['id', 'name', 'email', 'organizationName', 'role', 'status', 'createdAt'], 'user row');
  hasKeys(d.monthlyNewUsers[0], ['month', 'count'], 'monthly point');
  assert.equal(res.meta.total, 48); // pagination comes from the user list, not the statistics
});

test('users: organizationId is sent as organization', () => {
  assert.deepEqual(toUserParams({ page: 1, limit: 8, search: '', role: 'admin', organizationId: 'ORG-1001' }), { page: 1, limit: 8, role: 'admin', organization: 'ORG-1001' });
});

test('analytics: every field the Analytics page reads is present', () => {
  const { data } = adaptAnalytics(fx('analytics'));
  hasKeys(data, ['range', 'monthlyOrganizations', 'monthlyUsers', 'statusDistribution', 'organizationUserComparison', 'growth'], 'analytics');
  hasKeys(data.growth, ['newOrganizations', 'previousNewOrganizations', 'organizationGrowthPct', 'newUsers', 'previousNewUsers', 'userGrowthPct', 'averageUsersPerOrganization', 'activeOrganizationRate'], 'growth');
  hasKeys(data.organizationUserComparison[0], ['name', 'admin', 'manager', 'viewer', 'total'], 'comparison row');
  assert.equal(data.growth.newOrganizations, 1);
  assert.equal(data.growth.previousNewOrganizations, 2);
  assert.equal(data.growth.organizationGrowthPct, -50);
  assert.equal(data.growth.activeOrganizationRate, 60);
});

test('analytics: a missing percentage stays null so the page shows "No previous period"', () => {
  const res = fx('analytics');
  res.data.summary.userGrowthPct = null;
  assert.equal(adaptAnalytics(res).data.growth.userGrowthPct, null);
});

test('activity logs: shape and pagination match the Activity Logs page', () => {
  const res = fx('activityLogs');
  hasKeys(res.data[0], ['id', 'action', 'description', 'organization', 'user', 'createdAt'], 'log');
  hasKeys(res.data[0].organization, ['id', 'name'], 'log organization');
  hasKeys(res.meta, ['page', 'limit', 'total', 'totalPages'], 'pagination');
});

test('settings: the profile body carries only name and phone (never the email)', () => {
  assert.deepEqual(toProfileBody({ name: 'Asha', email: 'new@x.io', phone: '123', role: 'owner' }), { name: 'Asha', phone: '123' });
});

test('settings: the platform form text becomes real numbers, unknown fields are dropped', () => {
  const body = toPlatformConfigBody({ platformName: 'T', supportEmail: 'a@b.co', defaultNewOrgStatus: 'pending', maxUsersPerOrganization: '250', allowSelfRegistration: true, maintenanceMode: false, _id: 'x', key: 'default' });
  assert.deepEqual(body, { platformName: 'T', supportEmail: 'a@b.co', defaultNewOrgStatus: 'pending', allowSelfRegistration: true, maintenanceMode: false, maxUsersPerOrganization: 250 });
  assert.equal(toPlatformConfigBody({ maxUsersPerOrganization: 500 }).maxUsersPerOrganization, 500);
  assert.equal(toPlatformConfigBody({ maxUsersPerOrganization: '' }).maxUsersPerOrganization, 0); // rejected by the API with a field error
  assert.ok(Number.isNaN(toPlatformConfigBody({ maxUsersPerOrganization: 'abc' }).maxUsersPerOrganization));
});

test('clean removes empty values but keeps 0 and false', () => {
  assert.deepEqual(clean({ a: '', b: undefined, c: null, d: 0, e: false, f: 'x' }), { d: 0, e: false, f: 'x' });
});
