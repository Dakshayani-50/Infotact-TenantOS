import ApiError from '../utils/ApiError.js';
import { ok } from '../utils/response.js';
import { buildMeta } from '../utils/pagination.js';
import { cleanString } from '../utils/validators.js';
import { orgDto, userDto, logDto, adminActor } from '../utils/dto.js';
import { buildOrgQuery } from '../utils/orgQuery.js';

export const STATUS_ACTIONS = { active: 'organization_activated', suspended: 'organization_suspended' };

const plain = (doc) => (typeof doc?.toObject === 'function' ? doc.toObject() : doc);

// Organization rules, written without any database code. The data helpers are passed in
// (dependency injection), exactly like authHandlers.js, so every rule can be tested with fakes.
// The real wiring is in organizationController.js.
export function createOrganizationHandlers({
  listOrganizations,
  findOrganization,
  countUsers,
  saveStatus,
  recordActivity,
  // () => { roles: { admin: n }, recentUsers: [...], recentLogs: [...] }   for the details dialog
  orgDetailsExtras = async () => ({ roles: {}, recentUsers: [], recentLogs: [] }),
  logError = console.error,
}) {
  // GET /organizations?search=&status=&sort=&order=&page=&limit=
  const list = async (req, res) => {
    const q = buildOrgQuery(req.query);
    const { rows, total } = await listOrganizations(q);
    return ok(res, rows.map(orgDto), buildMeta(q.page, q.limit, total));
  };

  // GET /organizations/:id   (ORG-1001 or the database id)
  const details = async (req, res) => {
    const org = await findOrganization(req.params.id);
    if (!org) throw new ApiError('Organization not found.', 404, undefined, 'ORG_NOT_FOUND');
    const [usersCount, extras] = await Promise.all([countUsers(org._id), orgDetailsExtras(org._id)]);
    const base = plain(org);
    return ok(res, {
      ...orgDto({ ...base, usersCount }),
      roleBreakdown: { admin: extras.roles.admin || 0, manager: extras.roles.manager || 0, viewer: extras.roles.viewer || 0 },
      recentUsers: extras.recentUsers.map((u) => userDto(u, base)),
      recentActivities: extras.recentLogs.map(logDto),
    });
  };

  // PATCH /organizations/:id/status   body: { status: 'active' | 'suspended', reason?: string }
  const changeStatus = async (req, res) => {
    const status = cleanString(req.body?.status, { max: 20 }).toLowerCase();
    if (!STATUS_ACTIONS[status]) {
      throw new ApiError('Validation failed.', 422, { status: 'Status must be "active" or "suspended".' });
    }
    const reason = cleanString(req.body?.reason, { max: 300 });

    const org = await findOrganization(req.params.id);
    if (!org) throw new ApiError('Organization not found.', 404, undefined, 'ORG_NOT_FOUND');
    if (org.status === status) {
      throw new ApiError(`Organization is already ${status}.`, 409, undefined, 'ALREADY_IN_STATUS');
    }

    const previous = org.status;
    const updated = await saveStatus(org, { status, by: req.admin.name });

    // The status change is already saved. If writing the audit entry fails we log it for the
    // operator instead of telling the admin the change failed (it did not).
    try {
      await recordActivity({
        action: STATUS_ACTIONS[status],
        description: `${updated.name} changed from ${previous} to ${status}${reason ? `. Reason: ${reason}` : '.'}`,
        organization: updated,
        actor: adminActor(req.admin),
      });
    } catch (err) {
      logError('Audit log write failed for organization status change:', err);
    }

    const usersCount = await countUsers(updated._id);
    return ok(res, orgDto({ ...plain(updated), usersCount }));
  };

  return { list, details, changeStatus };
}
