// ============================================================================
// MOCK API - FOR DEVELOPMENT ONLY (used when VITE_USE_MOCK=true)
// ----------------------------------------------------------------------------
// Mirrors the request/response formats of the real Express backend so the UI
// does not change when we switch to real APIs. Data comes from data/sampleData.js
// and is kept in localStorage so status changes survive a page refresh.
// ============================================================================

import { buildSeed, SUPER_ADMIN } from '../data/sampleData';
import { ACTION_LABELS } from '../constants';

const STORAGE_KEY = 'tenantos_sample_db_v1';
const DAY = 86400000;

export class ApiError extends Error {
  constructor(message, status = 400, errors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const ok = (data, meta) => ({ success: true, data, ...(meta ? { meta } : {}) });

function save(d) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* storage may be unavailable - ignore */
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* fall through to a fresh seed */
  }
  const seed = buildSeed();
  save(seed);
  return seed;
}

let db = load();

// Sample credential. It is kept in the saved sample state (not just memory) so that a password
// reset still works after the page reloads. Sample data only: never do this with real passwords.
const DEFAULT_PASSWORD = 'Admin@123';
const sampleState = () => {
  db.sample = db.sample || { password: null, resetTokens: {} };
  return db.sample;
};
const currentPasswordValue = () => sampleState().password || DEFAULT_PASSWORD;

// ---------------------------------------------------------------- helpers
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = (d) => d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
const rangeMonths = (range) => ({ '3m': 3, '6m': 6, '12m': 12 }[range] || 12);

function paginate(items, page = 1, limit = 10) {
  const p = Math.max(parseInt(page, 10) || 1, 1);
  const l = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
  const total = items.length;
  const totalPages = Math.max(Math.ceil(total / l), 1);
  return { items: items.slice((p - 1) * l, p * l), pagination: { page: p, limit: l, total, totalPages } };
}

const usersCountFor = (orgId) => db.users.filter((u) => u.organizationId === orgId).length;
const withCount = (org) => ({ ...org, usersCount: usersCountFor(org.id) });
const orgName = (id) => db.organizations.find((o) => o.id === id)?.name || 'Unknown';

function buildMonthly(records, field, from, to) {
  const buckets = [];
  let cursor = startOfMonth(from);
  const last = startOfMonth(to);
  while (cursor <= last) {
    buckets.push({ key: monthKey(cursor), month: monthLabel(cursor), start: cursor, end: addMonths(cursor, 1), count: 0, cumulative: 0 });
    cursor = addMonths(cursor, 1);
  }
  buckets.forEach((b) => {
    b.count = records.filter((r) => {
      const t = new Date(r[field]);
      return t >= b.start && t < b.end;
    }).length;
    b.cumulative = records.filter((r) => new Date(r[field]) < b.end).length;
  });
  return buckets.map(({ key, month, count, cumulative }) => ({ key, month, count, cumulative }));
}

const statusDistribution = () =>
  ['active', 'suspended', 'pending'].map((status) => ({
    status,
    count: db.organizations.filter((o) => o.status === status).length,
  }));

const roleCount = (role, list = db.users) => list.filter((u) => u.role === role).length;

function addLog(action, description, organization, user) {
  const maxId = db.activityLogs.reduce((m, l) => Math.max(m, parseInt(l.id.replace('LOG-', ''), 10)), 5000);
  const entry = { id: `LOG-${maxId + 1}`, action, description, organization, user, createdAt: new Date().toISOString() };
  db.activityLogs.push(entry);
  return entry;
}

const logView = (l) => ({ ...l });
const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

// ---------------------------------------------------------------- auth
export async function login({ email, password }) {
  await wait(400);
  const e = String(email || '').trim().toLowerCase();
  if (e === SUPER_ADMIN.email && password === currentPasswordValue()) {
    const user = { ...SUPER_ADMIN, ...db.settings.profile };
    return ok({ token: 'sample-token-not-a-real-jwt', user });
  }
  // Demo of the role rule: a tenant admin must never get into the platform console.
  if (e === 'tenantadmin@acme-logistics.com' && password === 'Tenant@123') {
    throw new ApiError('Access denied. Super Admin role required.', 403);
  }
  throw new ApiError('Invalid email or password.', 401);
}

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const PROVIDER_NAMES = { google: 'Google', microsoft: 'Microsoft' };

function newSampleToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const isSuperAdminEmail = (e) => e === SUPER_ADMIN.email || e === db.settings.profile.email.toLowerCase();

// Sign in with Google / Microsoft (SIMULATED in sample mode).
// Real sign-in needs the backend plus client IDs from Google Cloud / Microsoft Entra.
// Rule shown here: the provider account's email must belong to an existing Super Admin.
export async function oauthLogin({ provider, email }) {
  await wait(500);
  if (!PROVIDER_NAMES[provider]) throw new ApiError('Unknown sign-in provider.', 400);
  const e = String(email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(e)) throw new ApiError('Enter a valid email address.', 422, { email: 'Enter a valid email address.' });
  if (!isSuperAdminEmail(e)) {
    throw new ApiError(`That ${PROVIDER_NAMES[provider]} account is not registered as a Super Admin. Ask an existing Super Admin for access.`, 403);
  }
  addLog('login', `Super Admin signed in with ${PROVIDER_NAMES[provider]}`, null, { id: SUPER_ADMIN.id, name: db.settings.profile.name });
  save(db);
  return ok({ token: 'sample-token-not-a-real-jwt', user: { ...SUPER_ADMIN, ...db.settings.profile } });
}

// Forgot password. The reply is deliberately the same whether or not the email exists,
// so the form cannot be used to discover which emails are registered.
export async function forgotPassword({ email }) {
  await wait(500);
  const e = String(email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(e)) throw new ApiError('Enter a valid email address.', 422, { email: 'Enter a valid email address.' });
  const message = 'If an account exists for that email, a password reset link has been sent.';
  if (!isSuperAdminEmail(e)) return ok({ message });

  const token = newSampleToken();
  sampleState().resetTokens[token] = { expires: Date.now() + 30 * 60 * 1000 };
  save(db);
  // No email can be sent in sample mode, so the link is returned for the screen to show.
  return ok({ message, devResetLink: `${window.location.origin}/reset-password?token=${token}` });
}

export async function resetPassword({ token, password }) {
  await wait(500);
  if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new ApiError('Validation failed.', 422, { password: 'Use at least 8 characters, with letters and numbers.' });
  }
  const tokens = sampleState().resetTokens;
  const entry = tokens[token];
  if (!entry || entry.expires < Date.now()) {
    throw new ApiError('This reset link is invalid or has expired. Request a new one.', 400);
  }
  delete tokens[token]; // single use
  sampleState().password = password;
  addLog('admin_action', 'Reset account password via the forgot-password link', null, { id: SUPER_ADMIN.id, name: db.settings.profile.name });
  save(db);
  return ok({ message: 'Your password has been updated.' });
}

export async function me() {
  await wait(100);
  return ok({ user: { ...SUPER_ADMIN, ...db.settings.profile } });
}

// ---------------------------------------------------------------- dashboard
export async function getDashboard({ range = '12m' } = {}) {
  await wait();
  const months = rangeMonths(range);
  const now = new Date();
  const from = addMonths(now, -(months - 1));
  const orgGrowth = buildMonthly(db.organizations, 'registeredAt', from, now);
  const userGrowth = buildMonthly(db.users, 'createdAt', from, now);
  const dist = statusDistribution();
  const count = (s) => dist.find((d) => d.status === s).count;
  const rangeStart = startOfMonth(from);

  return ok({
    stats: {
      totalOrganizations: db.organizations.length,
      totalUsers: db.users.length,
      activeOrganizations: count('active'),
      suspendedOrganizations: count('suspended'),
      pendingOrganizations: count('pending'),
      newOrganizationsInRange: db.organizations.filter((o) => new Date(o.registeredAt) >= rangeStart).length,
      newUsersInRange: db.users.filter((u) => new Date(u.createdAt) >= rangeStart).length,
    },
    organizationGrowth: orgGrowth,
    userGrowth,
    statusDistribution: dist,
    usersByOrganization: db.organizations
      .map((o) => ({ name: o.name, users: usersCountFor(o.id) }))
      .sort((a, b) => b.users - a.users)
      .slice(0, 8),
    recentOrganizations: [...db.organizations]
      .sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt))
      .slice(0, 5)
      .map(withCount),
    recentActivities: [...db.activityLogs].sort(newestFirst).slice(0, 6).map(logView),
  });
}

// ---------------------------------------------------------------- organizations
export async function getOrganizations({ page = 1, limit = 10, search = '', status = '', sortBy = 'registeredAt', order = 'desc' } = {}) {
  await wait(200);
  let list = db.organizations.map(withCount);
  const q = search.trim().toLowerCase();
  if (q) list = list.filter((o) => [o.name, o.id, o.subdomain].some((v) => v.toLowerCase().includes(q)));
  if (status) list = list.filter((o) => o.status === status);

  const dir = order === 'asc' ? 1 : -1;
  const allowed = ['name', 'registeredAt', 'usersCount', 'status'];
  const key = allowed.includes(sortBy) ? sortBy : 'registeredAt';
  list.sort((a, b) => {
    const av = key === 'registeredAt' ? new Date(a[key]).getTime() : a[key];
    const bv = key === 'registeredAt' ? new Date(b[key]).getTime() : b[key];
    if (av < bv) return -1 * dir;
    if (av > bv) return 1 * dir;
    return 0;
  });

  const { items, pagination } = paginate(list, page, limit);
  return ok(items, pagination);
}

export async function getOrganizationById(id) {
  await wait(150);
  const org = db.organizations.find((o) => o.id === id);
  if (!org) throw new ApiError('Organization not found.', 404);
  const members = db.users.filter((u) => u.organizationId === id);
  return ok({
    ...withCount(org),
    roleBreakdown: {
      admin: roleCount('admin', members),
      manager: roleCount('manager', members),
      viewer: roleCount('viewer', members),
    },
    recentUsers: [...members].sort(newestFirst).slice(0, 5),
    recentActivities: db.activityLogs.filter((l) => l.organization?.id === id).sort(newestFirst).slice(0, 5),
  });
}

export async function updateOrganizationStatus(id, { status, reason = '' } = {}) {
  await wait(350);
  if (!['active', 'suspended'].includes(status)) {
    throw new ApiError('Status must be "active" or "suspended".', 422);
  }
  const org = db.organizations.find((o) => o.id === id);
  if (!org) throw new ApiError('Organization not found.', 404);
  if (org.status === status) throw new ApiError(`Organization is already ${status}.`, 409);

  org.status = status;
  const suffix = reason.trim() ? ` Reason: ${reason.trim()}` : '';
  addLog(
    status === 'active' ? 'organization_activated' : 'organization_suspended',
    `Organization "${org.name}" ${status === 'active' ? 'activated' : 'suspended'} by Super Admin.${suffix}`,
    { id: org.id, name: org.name },
    { id: SUPER_ADMIN.id, name: db.settings.profile.name },
  );
  save(db);
  return ok(withCount(org));
}

// ---------------------------------------------------------------- users
export async function getUsers({ page = 1, limit = 10, search = '', role = '', organizationId = '' } = {}) {
  await wait(200);
  const now = Date.now();
  const sixAgo = addMonths(new Date(), -5);

  const summary = {
    totalUsers: db.users.length,
    admins: roleCount('admin'),
    managers: roleCount('manager'),
    viewers: roleCount('viewer'),
    newUsersLast30Days: db.users.filter((u) => now - new Date(u.createdAt).getTime() <= 30 * DAY).length,
  };

  const usersByOrganization = db.organizations
    .map((o) => {
      const m = db.users.filter((u) => u.organizationId === o.id);
      return { id: o.id, name: o.name, total: m.length, admin: roleCount('admin', m), manager: roleCount('manager', m), viewer: roleCount('viewer', m) };
    })
    .sort((a, b) => b.total - a.total);

  let list = db.users.map((u) => ({ ...u, organizationName: orgName(u.organizationId) }));
  const q = search.trim().toLowerCase();
  if (q) list = list.filter((u) => [u.name, u.email, u.id].some((v) => v.toLowerCase().includes(q)));
  if (role) list = list.filter((u) => u.role === role);
  if (organizationId) list = list.filter((u) => u.organizationId === organizationId);
  list.sort(newestFirst);

  const { items, pagination } = paginate(list, page, limit);
  return ok(
    {
      summary,
      roleDistribution: [
        { role: 'admin', count: summary.admins },
        { role: 'manager', count: summary.managers },
        { role: 'viewer', count: summary.viewers },
      ],
      usersByOrganization,
      monthlyNewUsers: buildMonthly(db.users, 'createdAt', sixAgo, new Date()),
      organizations: db.organizations.map((o) => ({ id: o.id, name: o.name })),
      users: items,
    },
    pagination,
  );
}

// ---------------------------------------------------------------- analytics
export async function getAnalytics({ from, to } = {}) {
  await wait();
  const end = to ? new Date(to) : new Date();
  const start = from ? new Date(from) : addMonths(end, -11);
  if (start > end) throw new ApiError('"from" must be earlier than "to".', 422);

  const monthlyOrganizations = buildMonthly(db.organizations, 'registeredAt', start, end);
  const monthlyUsers = buildMonthly(db.users, 'createdAt', start, end);

  const span = end.getTime() - start.getTime();
  const prevStart = new Date(start.getTime() - span);
  const inRange = (list, field, a, b) => list.filter((r) => { const t = new Date(r[field]); return t >= a && t <= b; }).length;
  const pct = (cur, prev) => (prev === 0 ? null : Math.round(((cur - prev) / prev) * 1000) / 10);

  const newOrgs = inRange(db.organizations, 'registeredAt', start, end);
  const prevOrgs = inRange(db.organizations, 'registeredAt', prevStart, start);
  const newUsers = inRange(db.users, 'createdAt', start, end);
  const prevUsers = inRange(db.users, 'createdAt', prevStart, start);
  const activeCount = db.organizations.filter((o) => o.status === 'active').length;

  return ok({
    range: { from: start.toISOString(), to: end.toISOString() },
    monthlyOrganizations,
    monthlyUsers,
    statusDistribution: statusDistribution(),
    organizationUserComparison: db.organizations
      .map((o) => {
        const m = db.users.filter((u) => u.organizationId === o.id);
        return { name: o.name, admin: roleCount('admin', m), manager: roleCount('manager', m), viewer: roleCount('viewer', m), total: m.length };
      })
      .sort((a, b) => b.total - a.total),
    growth: {
      newOrganizations: newOrgs,
      previousNewOrganizations: prevOrgs,
      organizationGrowthPct: pct(newOrgs, prevOrgs),
      newUsers,
      previousNewUsers: prevUsers,
      userGrowthPct: pct(newUsers, prevUsers),
      averageUsersPerOrganization: db.organizations.length ? Math.round((db.users.length / db.organizations.length) * 10) / 10 : 0,
      activeOrganizationRate: db.organizations.length ? Math.round((activeCount / db.organizations.length) * 1000) / 10 : 0,
    },
  });
}

// ---------------------------------------------------------------- activity logs
export async function getActivityLogs({ page = 1, limit = 10, search = '', action = '', from = '', to = '' } = {}) {
  await wait(200);
  let list = [...db.activityLogs];
  const q = search.trim().toLowerCase();
  if (q) {
    list = list.filter((l) =>
      [l.description, l.organization?.name, l.user?.name, ACTION_LABELS[l.action]].some((v) => (v || '').toLowerCase().includes(q)),
    );
  }
  if (action) list = list.filter((l) => l.action === action);
  if (from) list = list.filter((l) => new Date(l.createdAt) >= new Date(from));
  if (to) list = list.filter((l) => new Date(l.createdAt) <= new Date(`${to}T23:59:59`));
  list.sort(newestFirst);
  const { items, pagination } = paginate(list, page, limit);
  return ok(items, pagination);
}

// ---------------------------------------------------------------- settings
export async function getProfile() {
  await wait(100);
  return ok({ ...SUPER_ADMIN, ...db.settings.profile });
}

export async function updateProfile({ name, email, phone }) {
  await wait(300);
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Name must be at least 2 characters.';
  if (!/^\S+@\S+\.\S+$/.test(email || '')) errors.email = 'Enter a valid email address.';
  if (Object.keys(errors).length) throw new ApiError('Validation failed.', 422, errors);
  db.settings.profile = { name: name.trim(), email: email.trim().toLowerCase(), phone: (phone || '').trim() };
  addLog('admin_action', 'Updated Super Admin profile', null, { id: SUPER_ADMIN.id, name: db.settings.profile.name });
  save(db);
  return ok({ ...SUPER_ADMIN, ...db.settings.profile });
}

export async function changePassword({ currentPassword, newPassword }) {
  await wait(400);
  if (currentPassword !== currentPasswordValue()) throw new ApiError('Current password is incorrect.', 401);
  if (!newPassword || newPassword.length < 8) throw new ApiError('New password must be at least 8 characters.', 422);
  sampleState().password = newPassword;
  addLog('admin_action', 'Changed account password', null, { id: SUPER_ADMIN.id, name: db.settings.profile.name });
  save(db);
  return ok({ message: 'Password updated (sample session only).' });
}

export async function getPlatformConfig() {
  await wait(100);
  return ok(db.settings.platform);
}

export async function updatePlatformConfig(config) {
  await wait(300);
  const errors = {};
  if (!config.platformName?.trim()) errors.platformName = 'Platform name is required.';
  if (!/^\S+@\S+\.\S+$/.test(config.supportEmail || '')) errors.supportEmail = 'Enter a valid email address.';
  const max = Number(config.maxUsersPerOrganization);
  if (!Number.isInteger(max) || max < 1) errors.maxUsersPerOrganization = 'Enter a whole number of 1 or more.';
  if (Object.keys(errors).length) throw new ApiError('Validation failed.', 422, errors);
  db.settings.platform = { ...config, maxUsersPerOrganization: max };
  addLog('admin_action', 'Updated platform configuration', null, { id: SUPER_ADMIN.id, name: db.settings.profile.name });
  save(db);
  return ok(db.settings.platform);
}

export async function resetSampleData() {
  await wait(200);
  db = buildSeed();
  save(db);
  return ok({ message: 'Sample data reset.' });
}