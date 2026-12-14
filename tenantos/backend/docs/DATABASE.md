# Database design (Module 4)

MongoDB with Mongoose. Models live in `backend/src/models/`.

## Collections

| Model | Default collection | Owner | Module 4 access |
|-------|--------------------|-------|-----------------|
| Organization | `organizations` | Modules 1 and 2 (shared) | Read, and change `status` only |
| User | `users` | Module 3 (shared) | **Read only** (statistics) |
| ActivityLog | `activity_logs` | Module 4 | Read and write |
| PlatformAdmin | `platform_admins` | Module 4 | Read and write |
| PlatformConfig | `tenantos_platform_config` | Module 4 | Read and write (one document) |
| Counter | `tenantos_counters` | Module 4 | Hands out readable IDs |

Collection names come from environment variables (`ORGANIZATIONS_COLLECTION`, `USERS_COLLECTION`, `ACTIVITY_LOGS_COLLECTION`, `PLATFORM_ADMINS_COLLECTION`), so no code change is needed to point at the shared collections.

## Fields

### Organization
| Field | Type | Notes |
|-------|------|-------|
| `_id` | ObjectId | Real primary key |
| `orgCode` | String, unique | Readable ID, e.g. `ORG-1001`. The API returns it as `id` |
| `name` | String | 2 to 120 characters |
| `subdomain` | String, unique | Lowercase letters, numbers, hyphens. Used by Module 1 for tenant routing |
| `status` | `active` / `suspended` / `pending` | Indexed. Changed only through the status API, which writes an audit log |
| `tenantDb` | String | Module 2: tenant database name, if each tenant has its own |
| `registeredAt` | Date | Indexed. Registration date |
| `statusChangedAt`, `statusChangedBy` | Date, String | Who last changed the status |

The **user count is not stored**. It is calculated from the users collection, so there is one source of truth and it can never drift.

### User (tenant user, not a platform admin)
| Field | Type | Notes |
|-------|------|-------|
| `userCode` | String, unique | `USR-2001` |
| `name`, `email` | String | Email lowercased. Unique per organization |
| `organization` | ObjectId, ref Organization | Indexed |
| `role` | `admin` / `manager` / `viewer` | Tenant roles from Module 3 |
| `status` | `active` / `inactive` | Account status |
| `createdAt` | Date | Indexed |

There is deliberately **no password field**: tenant authentication belongs to Module 3.

### ActivityLog (audit trail)
| Field | Type | Notes |
|-------|------|-------|
| `logCode` | String, unique | `LOG-5001` |
| `action` | enum | `organization_created`, `organization_activated`, `organization_suspended`, `user_registered`, `admin_action`, `login` |
| `description` | String | Human-readable, up to 500 characters |
| `organization` | ObjectId, ref Organization | Optional |
| `organizationCode`, `organizationName` | String | **Snapshot** copied at write time |
| `actorId`, `actorName`, `actorType` | String | Who did it: `platform_admin`, `tenant_user` or `system` |
| `createdAt` | Date | Indexed |

Names are copied into the log so an old entry still reads correctly after an organization is renamed or deleted.

### PlatformAdmin (Super Admin accounts)
| Field | Type | Notes |
|-------|------|-------|
| `name`, `email` (unique), `phone` | String | |
| `passwordHash` | String, **not returned by default** | bcrypt hash. Absent for accounts that only use Google or Microsoft |
| `status` | `pending` / `active` / `disabled` | `pending` accounts cannot sign in until an active Super Admin approves them |
| `providers` | `[{ name, subject }]` | Linked Google or Microsoft identity |
| `resetTokenHash`, `resetTokenExpires` | **not returned by default** | Only the SHA-256 hash of the emailed token is stored |
| `lastLoginAt`, `approvedBy`, `requestedVia`, `createdAt` | | |

Platform admins have their **own collection**. A tenant user, even one whose role is "admin", can never become a Super Admin because the two are never mixed.

## Relationships

```
Organization 1 ───< User            (User.organization → Organization._id)
Organization 1 ───< ActivityLog     (ActivityLog.organization, optional)
PlatformAdmin ... ActivityLog        (copied into actorId / actorName)
```

## Sample data versus real data

Sample data goes into a database whose name contains `sample` (the default is `tenantos_sample`). The sample-data script (a later commit) refuses to run against any other database name, so fictional data cannot end up in the real database by accident.

## Integration checklist (for when the other modules are ready)

1. Agree the real field names with Modules 1, 2 and 3 for Organization and User.
2. Set the four `*_COLLECTION` variables to the shared collection names.
3. If a field name differs, change it in the model **and** in `src/utils/dto.js`. The API shape the frontend sees stays the same.
4. Organizations created by other modules have no `orgCode`. The API falls back to the database `_id` as the ID, so nothing breaks. A backfill script can add readable codes later.
5. Never run the sample-data script against the shared database.
