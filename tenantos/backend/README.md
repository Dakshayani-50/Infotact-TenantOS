# TenantOS Module 4: Backend (Express + MongoDB)

Platform-level API for the Super Admin console.

## Status

| Step | State |
|------|-------|
| Server, config, error handling, validators, `/health` | Done (this commit) |
| Database models and API response mapping (`src/models`, `src/utils/dto.js`, `docs/DATABASE.md`) | Done (this commit) |
| JWT auth, dashboard / organizations / users / analytics / activity APIs | Next commits |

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

## Run the tests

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
│  ├─ middleware/      errorHandler.js (one JSON error format for everything)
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
