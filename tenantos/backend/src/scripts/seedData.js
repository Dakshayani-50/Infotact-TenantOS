// Sample data for development and demos: 10 organizations, 48 users, and a matching audit trail.
// Pure and deterministic (no randomness, no database), so it is easy to test and always produces
// the same data for the same "now". The database writing is in seed.js.

const DAY = 24 * 60 * 60 * 1000;

// name, subdomain, status, days ago it registered, how many users it has
const ORGS = [
  ['Northwind Traders', 'northwind', 'active', 335, 12],
  ['Bluepeak Analytics', 'bluepeak', 'active', 300, 9],
  ['Greenfield Schools', 'greenfield', 'active', 262, 8],
  ['Harbor Health', 'harborhealth', 'suspended', 228, 6],
  ['Summit Logistics', 'summitlog', 'active', 190, 5],
  ['Orchid Retail', 'orchidretail', 'active', 150, 4],
  ['Cedar Finance', 'cedarfinance', 'suspended', 112, 2],
  ['Riverstone Labs', 'riverstone', 'active', 75, 2],
  ['Maple Foods', 'maplefoods', 'pending', 38, 0],
  ['Zenith Energy', 'zenithenergy', 'pending', 12, 0],
];

const FIRST = ['Aarav', 'Diya', 'Rohan', 'Meera', 'Kiran', 'Sana', 'Arjun', 'Ishita', 'Vikram', 'Nisha', 'Rahul', 'Priya', 'Karthik', 'Anaya', 'Dev', 'Lakshmi'];
const LAST = ['Sharma', 'Reddy', 'Patel', 'Nair', 'Iyer', 'Khan', 'Rao', 'Gupta', 'Das', 'Menon', 'Verma', 'Naidu'];

// Role mix per organization position: the first user is always the organization's admin.
const roleFor = (i) => (i === 0 ? 'admin' : i % 4 === 1 ? 'manager' : i % 7 === 3 ? 'admin' : 'viewer');
const statusFor = (orgStatus, i) => (orgStatus === 'suspended' || i % 9 === 8 ? 'inactive' : 'active');

export const SEED_SUBDOMAINS = ORGS.map((o) => o[1]);
export const SEED_ADMIN = { id: 'seed', name: 'Seed Script', type: 'system' };

export function buildSeedData(now = new Date()) {
  const at = (daysAgo, extraMs = 0) => new Date(now.getTime() - daysAgo * DAY + extraMs);

  const organizations = ORGS.map(([name, subdomain, status, daysAgo]) => ({ name, subdomain, status, registeredAt: at(daysAgo) }));

  let n = 0; // running counter so names and emails never repeat
  const users = [];
  ORGS.forEach(([, subdomain, orgStatus, orgDaysAgo, count], orgIndex) => {
    for (let i = 0; i < count; i += 1) {
      const first = FIRST[n % FIRST.length];
      const last = LAST[(n * 5 + 3) % LAST.length];
      // Joined some time after the organization registered, never in the future.
      const joinedDaysAgo = Math.max(orgDaysAgo - 2 - ((i * 23 + orgIndex * 7) % Math.max(orgDaysAgo - 2, 1)), 0);
      users.push({
        orgIndex,
        name: `${first} ${last}`,
        email: `${first}.${last}.${n}@${subdomain}.example`.toLowerCase(),
        role: roleFor(i),
        status: statusFor(orgStatus, i),
        createdAt: at(joinedDaysAgo, 9 * 60 * 60 * 1000),
      });
      n += 1;
    }
  });

  // Audit trail, oldest first. Each entry says which organization (and optionally which user) it is about.
  const logs = [];
  organizations.forEach((org, orgIndex) => {
    logs.push({ orgIndex, action: 'organization_created', description: `${org.name} registered on the platform.`, createdAt: org.registeredAt });
    if (org.status === 'active') {
      logs.push({ orgIndex, action: 'organization_activated', description: `${org.name} changed from pending to active.`, createdAt: new Date(org.registeredAt.getTime() + DAY) });
    }
    if (org.status === 'suspended') {
      logs.push({ orgIndex, action: 'organization_activated', description: `${org.name} changed from pending to active.`, createdAt: new Date(org.registeredAt.getTime() + DAY) });
      logs.push({ orgIndex, action: 'organization_suspended', description: `${org.name} changed from active to suspended. Reason: Unpaid invoice`, createdAt: new Date(now.getTime() - (20 + orgIndex * 3) * DAY) });
    }
  });
  // The first admin of each organization counts as a "user registered" event.
  const seenOrgs = new Set();
  users.forEach((u) => {
    if (seenOrgs.has(u.orgIndex)) return;
    seenOrgs.add(u.orgIndex);
    logs.push({ orgIndex: u.orgIndex, action: 'user_registered', description: `${u.name} joined ${organizations[u.orgIndex].name} as ${u.role}.`, createdAt: u.createdAt, actorName: u.name, actorType: 'tenant_user' });
  });
  logs.sort((a, b) => a.createdAt - b.createdAt);

  return { organizations, users, logs };
}
