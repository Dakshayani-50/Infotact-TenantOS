# TenantOS Module 4: Backend (Express + MongoDB)

Platform-level API for the Super Admin console.

## Status

| Step | State |
|------|-------|
| Server, config, error handling, validators, `/health` | Done (this commit) |
| Database models and API response mapping (`src/models`, `src/utils/dto.js`, `docs/DATABASE.md`) | Done (this commit) |
| JWT login and Super Admin authorization (`/api/auth/*`, `requireSuperAdmin`) | Done (this commit) |
| Dashboard and organizations APIs (`/api/super-admin/dashboard`, `/api/super-admin/organizations`) | Done (this commit) |
| Users, analytics and activity-log APIs | Done |
| Sample-data seed script (`npm run seed`) | Done (this commit) |

## Run it (Windows PowerShell)

You need Node.js 18.17 or newer and a MongoDB database (local MongoDB Community Server on port 27017, or a MongoDB Atlas connection string).

```powershell
cd path\to\tenantos\backend
npm install
Copy-Item .env.example .env
```

Open `.env` and set a real `JWT_SECRET`. Generate one with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then start the server:

```powershell
npm run dev
```

Check it at <http://localhost:5000/health>. You should see:

```json
{ "success": true, "data": { "status": "ok", "module": "module4-super-admin", "database": "connected", "time": "..." } }
```

If it says `database: "disconnected"` or the server exits with "MongoDB is not reachable", MongoDB is not running or `MONGODB_URI` in `.env` is wrong.

## Create your first Super Admin

There is no public sign-up for the first admin, so create it from the command line (server must have access to MongoDB):

```powershell
npm run create-admin -- --name "Your Name" --email you@company.com
```

You are asked for a password (hidden while typing). It must be 8 to 72 characters with letters and numbers, and is stored only as a bcrypt hash.

## Sign-in and authorization

| Method | Path | Who |
|--------|------|-----|
| POST | `/api/auth/super-admin/login` | Anyone (limited to 10 attempts per 15 minutes per IP) |
| GET | `/api/auth/me` | Signed-in Super Admin |
| GET | `/api/super-admin/ping` | Signed-in Super Admin (proves the gate works) |

Login request and response:

```json
POST /api/auth/super-admin/login
{ "email": "you@company.com", "password": "..." }

200 { "success": true, "data": { "token": "<JWT>", "user": { "id": "...", "name": "...", "email": "...", "phone": "", "role": "super_admin" } } }
401 { "success": false, "message": "Invalid email or password." }
403 { "success": false, "message": "Your account is awaiting approval by an existing Super Admin.", "code": "PENDING_APPROVAL" }
422 { "success": false, "message": "Validation failed.", "errors": { "email": "Enter a valid email address." } }
```

Send the token on every later request: `Authorization: Bearer <token>`.

**How a request is checked** (`src/middleware/authFactory.js`). All of these must be true:
1. The `Authorization: Bearer` header is present.
2. The token has a valid signature, is not expired, and was issued by this platform.
3. The token says `role = super_admin` **and** `type = platform`. A tenant administrator's token is refused with 403 even if its signature is valid.
4. The account still exists in `platform_admins` and its status is `active`. A deleted or disabled admin loses access immediately, even with an unexpired token.

Every route in `src/routes/superAdminRoutes.js` is protected by one `router.use(requireSuperAdmin)` line, so a route added later cannot be left open by mistake.

## Dashboard and organizations API

All routes need `Authorization: Bearer <token>` from a Super Admin (see above). They need MongoDB 5.0 or newer (Atlas free clusters and current local installs qualify).

| Method | Path | What it does |
|--------|------|--------------|
| GET | `/api/super-admin/dashboard?range=3m\|6m\|12m` | Stat cards, organization and user growth (monthly and cumulative), status split, users per organization (top 10), 5 recent registrations, 8 recent activities |
| GET | `/api/super-admin/organizations` | List. Query: `search` (name, subdomain or code), `status` (`active`, `suspended`, `pending`), `sort` (`name`, `subdomain`, `status`, `registeredAt`, `usersCount`), `order` (`asc`, `desc`), `page`, `limit` (max 100) |
| GET | `/api/super-admin/organizations/:id` | One organization with its user count. `:id` is `ORG-1001` or the database id |
| PATCH | `/api/super-admin/organizations/:id/status` | Body `{ "status": "active" \| "suspended", "reason": "optional" }`. Writes an audit-log entry |

List response: `{ "success": true, "data": [ ... ], "meta": { "page": 1, "limit": 10, "total": 23, "totalPages": 3 } }`.

Status-change errors: `422` invalid status, `404` unknown organization, `409` already in that status.

### Users, analytics and activity logs

| Method | Path | What it does |
|--------|------|--------------|
| GET | `/api/super-admin/users` | Tenant users with their organization. Query: `search` (name, email, code), `role` (`admin`, `manager`, `viewer`), `status` (`active`, `inactive`), `organization` (`ORG-1001`), `sort` (`name`, `email`, `role`, `status`, `createdAt`), `order`, `page`, `limit` |
| GET | `/api/super-admin/users/stats` | Role and status counts, new users in the range, monthly user growth, top 10 organizations by users. Takes the same range parameters as analytics |
| GET | `/api/super-admin/analytics` | Everything the Analytics charts need: summary numbers, organization and user growth (monthly and cumulative), status and role distribution, users per organization |
| GET | `/api/super-admin/activity-logs` | Audit trail, newest first. Query: `search`, `action`, `from`, `to` (YYYY-MM-DD, end day included), `page`, `limit` (default 20). `meta.actions` lists the valid action types |

Range for analytics and user stats: `?range=3m|6m|12m` (default `12m`), or exact days with `?from=YYYY-MM-DD&to=YYYY-MM-DD` (at most 36 months). Bad dates give `422` with a message per field.

## Sample data

Fill the database with 10 organizations, 48 users and a matching audit trail, so every dashboard page has something to show:

```powershell
npm run seed
```

Run it again any time; organizations that already exist are skipped. To recreate the sample data from scratch:

```powershell
npm run seed -- --reset
```

`--reset` removes only the 10 sample organizations (found by their subdomains, such as `northwind` and `bluepeak`) with their users and log entries. Nothing else in the database is touched, and the script refuses to run when `NODE_ENV=production`.

## Run the tests

`npm test` runs the automated tests (no database needed, including the authorization rules).

With the server running you can also attack it for real. In a second PowerShell window:

```powershell
$env:SMOKE_EMAIL = "you@company.com"; $env:SMOKE_PASSWORD = "your-password"; npm run smoke
```

It checks that missing, garbage, wrongly signed, unsigned and tenant-admin tokens are all refused, and that a correct login works.

## Run the unit tests

```powershell
npm test
```

These tests need no database. They cover the validators, pagination, month helpers, security helpers and the error handler.

## Folder structure

```
backend/
├─ .env.example        copy to .env (never commit .env)
├─ src/
│  ├─ server.js        starts the server and connects MongoDB
│  ├─ app.js           builds the Express app (security headers, CORS, JSON, routes)
│  ├─ config/          env.js (validated settings), db.js
│  ├─ models/          Organization, User, ActivityLog, PlatformAdmin, PlatformConfig, Counter
│  ├─ middleware/      errorHandler.js, authFactory.js / auth.js (Super Admin gate), rateLimiters.js
│  ├─ controllers/     *Handlers.js (rules, no database) and *Controller.js (wiring)
│  ├─ services/        orgQueries.js (MongoDB queries for dashboard and organizations)
│  ├─ routes/          authRoutes.js, superAdminRoutes.js
│  ├─ scripts/         createAdmin.js
│  └─ utils/           validators, pagination, month helpers, security helpers
└─ tests/
```

## API response format (every endpoint)

```json
{ "success": true,  "data": { }, "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 } }
{ "success": false, "message": "Validation failed.", "errors": { "email": "Enter a valid email." } }
```

## Notes

- `package.json` already lists the packages needed by later commits (JWT, bcrypt, rate limiting, email), so you only run `npm install` once.
- `.env` holds secrets. It is listed in `.gitignore` and must never be committed.
