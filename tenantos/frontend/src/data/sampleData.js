// ============================================================================
// SAMPLE DATA - FOR DEVELOPMENT ONLY
// ----------------------------------------------------------------------------
// Everything in this file is fictional. It is used only when VITE_USE_MOCK=true
// so the dashboard can be built and demonstrated before the real backend and
// the other TenantOS modules are available. It is NOT real platform data.
// ============================================================================

const DAY = 86400000;

// Small deterministic random generator so the sample data is the same every time.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const daysAgo = (d) => new Date(Date.now() - d * DAY).toISOString();

export const SUPER_ADMIN = {
  id: 'SA-0001',
  name: 'Platform Admin',
  email: 'admin@tenantos.io',
  role: 'super_admin',
  phone: '+91 90000 00000',
};

const ORG_SEED = [
  { name: 'Acme Logistics', subdomain: 'acme-logistics', status: 'active', ageDays: 335 },
  { name: 'Northwind Health', subdomain: 'northwind-health', status: 'active', ageDays: 305 },
  { name: 'Globex Fintech', subdomain: 'globex-fintech', status: 'active', ageDays: 245 },
  { name: 'Initech Software', subdomain: 'initech', status: 'active', ageDays: 215 },
  { name: 'Umbrella Retail', subdomain: 'umbrella-retail', status: 'suspended', ageDays: 185 },
  { name: 'Stark Manufacturing', subdomain: 'stark-mfg', status: 'active', ageDays: 125 },
  { name: 'Wayne Analytics', subdomain: 'wayne-analytics', status: 'suspended', ageDays: 95 },
  { name: 'Hooli Education', subdomain: 'hooli-edu', status: 'pending', ageDays: 62 },
  { name: 'Pied Piper Media', subdomain: 'pied-piper', status: 'active', ageDays: 35 },
  { name: 'Soylent Foods', subdomain: 'soylent-foods', status: 'active', ageDays: 6 },
];

const USERS_PER_ORG = [8, 7, 6, 6, 4, 5, 3, 2, 4, 3]; // 48 users in total

const FIRST = ['Aarav', 'Priya', 'Rohan', 'Ananya', 'Vikram', 'Neha', 'Karthik', 'Sneha', 'Arjun', 'Meera', 'Rahul', 'Divya', 'Siddharth', 'Kavya', 'Aditya', 'Ishita', 'Manish', 'Pooja', 'Nikhil', 'Swati', 'Varun', 'Lakshmi', 'Harsh', 'Tanvi'];
const LAST = ['Sharma', 'Reddy', 'Iyer', 'Patel', 'Nair', 'Gupta', 'Rao', 'Mehta', 'Singh', 'Kapoor', 'Joshi', 'Menon'];

export function buildSeed() {
  const rng = mulberry32(20260209);

  const organizations = ORG_SEED.map((o, i) => ({
    id: `ORG-${1001 + i}`,
    name: o.name,
    subdomain: o.subdomain,
    status: o.status,
    registeredAt: daysAgo(o.ageDays),
    tenantDb: `tenant_${o.subdomain.replace(/-/g, '_')}`,
    _ageDays: o.ageDays,
  }));

  const users = [];
  let n = 0;
  organizations.forEach((org, orgIdx) => {
    for (let k = 0; k < USERS_PER_ORG[orgIdx]; k += 1) {
      const first = FIRST[n % FIRST.length];
      const last = LAST[(n * 7 + Math.floor(n / 24) * 5 + 3) % LAST.length];
      let role = 'viewer';
      if (k === 0) role = 'admin';
      else {
        const r = rng();
        role = r < 0.12 ? 'admin' : r < 0.45 ? 'manager' : 'viewer';
      }
      const ageDays = k === 0 ? Math.max(org._ageDays - 1, 0) : org._ageDays * (1 - rng() * 0.9);
      users.push({
        id: `USR-${2001 + n}`,
        name: `${first} ${last}`,
        email: `${first}.${last}@${org.subdomain}.com`.toLowerCase(),
        organizationId: org.id,
        role,
        status: rng() < 0.9 ? 'active' : 'inactive',
        createdAt: daysAgo(ageDays),
      });
      n += 1;
    }
  });

  const SA = { id: SUPER_ADMIN.id, name: SUPER_ADMIN.name };
  const orgRef = (o) => ({ id: o.id, name: o.name });
  const logs = [];
  const push = (action, description, organization, user, at) =>
    logs.push({ action, description, organization, user, createdAt: at });

  organizations.forEach((org) => {
    const firstAdmin = users.find((u) => u.organizationId === org.id && u.role === 'admin');
    push('organization_created', `Organization "${org.name}" registered on the platform`, orgRef(org), { id: firstAdmin.id, name: firstAdmin.name }, org.registeredAt);
    if (org.status !== 'pending') {
      push('organization_activated', `Organization "${org.name}" activated after onboarding checks`, orgRef(org), SA, daysAgo(org._ageDays - 1));
    }
    if (org.status === 'suspended') {
      const reason = org.name === 'Umbrella Retail' ? 'overdue invoice' : 'compliance review';
      push('organization_suspended', `Organization "${org.name}" suspended. Reason: ${reason}`, orgRef(org), SA, daysAgo(Math.round(org._ageDays * 0.35)));
    }
  });

  users.forEach((u) => {
    const org = organizations.find((o) => o.id === u.organizationId);
    push('user_registered', `${u.name} joined as ${u.role}`, orgRef(org), { id: u.id, name: u.name }, u.createdAt);
  });

  [0.2, 1.1, 2.3, 3.4, 5.2, 7.1, 9.3, 12.2, 15.4, 20.1].forEach((d) => {
    push('login', 'Super Admin signed in', null, SA, daysAgo(d));
  });

  [
    ['Updated platform configuration', 4.4],
    ['Exported monthly growth report (CSV)', 8.2],
    ['Reviewed suspended organizations list', 13.6],
    ['Exported organization user comparison (CSV)', 26.8],
  ].forEach(([text, d]) => push('admin_action', text, null, SA, daysAgo(d)));

  logs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const activityLogs = logs.map((l, i) => ({ id: `LOG-${5001 + i}`, ...l }));

  organizations.forEach((o) => delete o._ageDays);

  return {
    organizations,
    users,
    activityLogs,
    settings: {
      profile: { name: SUPER_ADMIN.name, email: SUPER_ADMIN.email, phone: SUPER_ADMIN.phone },
      platform: {
        platformName: 'TenantOS',
        supportEmail: 'support@tenantos.io',
        defaultNewOrgStatus: 'pending',
        maxUsersPerOrganization: 500,
        allowSelfRegistration: true,
        maintenanceMode: false,
      },
    },
  };
}
