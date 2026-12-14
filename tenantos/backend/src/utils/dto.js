// DTO = "data transfer object": the exact JSON shape the frontend expects.
// Keeping this in one file means database field names can change without breaking the API.

export const orgDto = (o) => ({
  id: o.orgCode || String(o._id),
  name: o.name,
  subdomain: o.subdomain,
  status: o.status,
  registeredAt: o.registeredAt,
  tenantDb: o.tenantDb || null,
  usersCount: o.usersCount ?? 0,
});

export const userDto = (u, org) => ({
  id: u.userCode || String(u._id),
  name: u.name,
  email: u.email,
  organizationId: org?.orgCode || (org?._id ? String(org._id) : null),
  organizationName: org?.name || 'Unknown',
  role: u.role,
  status: u.status,
  createdAt: u.createdAt,
});

export const logDto = (l) => ({
  id: l.logCode || String(l._id),
  action: l.action,
  description: l.description,
  organization: l.organizationName ? { id: l.organizationCode || String(l.organization), name: l.organizationName } : null,
  user: l.actorName ? { id: l.actorId, name: l.actorName } : null,
  createdAt: l.createdAt,
});

export const adminDto = (a) => ({
  id: String(a._id),
  name: a.name,
  email: a.email,
  phone: a.phone || '',
  role: 'super_admin',
});

export const adminActor = (a) => ({ id: String(a._id), name: a.name, type: 'platform_admin' });
