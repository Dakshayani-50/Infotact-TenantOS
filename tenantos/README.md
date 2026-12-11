# TenantOS – Module 4: Super Admin, Analytics & System Integration

A platform-level console for the TenantOS multi-tenant SaaS. A Super Admin can monitor organizations and users, activate or suspend organizations, view analytics, and read the audit trail.

## Current status

| Part | Status |
|------|--------|
| Frontend (Phases 1–5): login, dashboard, organizations, user statistics, analytics + CSV export, activity logs, settings | Built, running on **sample data** |
| Backend (Express + MongoDB + JWT), Phases 6–8 | **Not built yet** (next step) |
| Frontend ↔ backend connection, Phase 9 | Not done |
| Integration with Modules 1–3 | Not done. Interfaces are prepared only |

All numbers you see right now are **fictional sample data**. A yellow banner on every page says so.

## Folder structure

```
tenantos/
├─ README.md
└─ frontend/
   ├─ .env                 ← VITE_USE_MOCK=true while there is no backend
   ├─ .env.example
   └─ src/
      ├─ components/       common/ (cards, modal, pagination…), charts/, layout/
      ├─ pages/            Login, Dashboard, Organizations, Users, Analytics, ActivityLogs, Settings
      ├─ routes/           AppRoutes, ProtectedRoute (Super Admin only)
      ├─ context/          AuthContext (JWT session), ToastContext
      ├─ services/         API layer: one file per area + apiClient (Axios)
      │                    mockApi.js  ← sample-data backend stand-in
      │                    integrationService.js ← hooks for Modules 1–3
      ├─ data/sampleData.js ← ALL sample data lives here, nowhere else
      ├─ hooks/, utils/, styles/
```

## Run the frontend (Windows PowerShell)

You need Node.js 18 or newer. Check with `node -v`.

```powershell
cd path\to\tenantos\frontend
npm install
npm run dev
```

Vite opens `http://localhost:5173`. If it does not open, paste that address into your browser.

**Sample login:** `admin@tenantos.io` / `Admin@123` (the login page has a "Fill sample credentials" button).

If `npm install` is blocked by PowerShell script policy, run once:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

## Sample data mode vs live mode

Controlled by `frontend/.env`:

```
VITE_USE_MOCK=true                      # sample data, no backend needed
VITE_API_BASE_URL=http://localhost:5000/api
```

Set `VITE_USE_MOCK=false` once the backend exists. Restart `npm run dev` after editing `.env`. Status changes you make in sample mode are saved in your browser's localStorage; **Settings → Module connections → Reset sample data** restores the originals.

## What to try

1. Sign in, then look at the dashboard. Change the date range at the top right.
2. **Organizations:** search "pied", filter by status, click column headers to sort, open **View**, then **Suspend** or **Activate** (a confirmation dialog appears, with an optional reason).
3. **Activity Logs:** the status change you just made appears at the top as an audit entry.
4. **Analytics:** change the date range, then use the **CSV** buttons.
5. **Settings:** edit your profile, change password (sample mode: current password is `Admin@123`), edit platform configuration, log out.
6. Sign-in with `tenantadmin@acme-logistics.com` / `Tenant@123` is rejected with "Super Admin role required". This demonstrates the role rule.
7. Visit `/dashboard` while logged out. You are redirected to `/login`.

## API contract the UI already uses

The service layer in `frontend/src/services/` calls these endpoints when `VITE_USE_MOCK=false`. Every response uses `{ success, data, meta? }`; errors use `{ success:false, message, errors? }`. Comments above each function in the service files show query parameters and bodies. The mock API in `mockApi.js` returns exactly these shapes, and the backend must match them.

| Method | Path |
|--------|------|
| POST | `/api/auth/super-admin/login` |
| GET | `/api/auth/me` |
| GET | `/api/super-admin/dashboard` |
| GET | `/api/super-admin/organizations` |
| GET | `/api/super-admin/organizations/:id` |
| PATCH | `/api/super-admin/organizations/:id/status` |
| GET | `/api/super-admin/users` |
| GET | `/api/super-admin/analytics` |
| GET | `/api/super-admin/activity-logs` |
| GET / PATCH | `/api/super-admin/profile` |
| PATCH | `/api/super-admin/password` |
| GET / PATCH | `/api/super-admin/platform-config` |

Items not in your original list (`/auth/*`, `/organizations/:id`, `/profile`, `/password`, `/platform-config`) are additions needed by the login, details dialog and Settings page. Confirm them with your team.

## Known limits (honest notes)

- The JWT in sample mode is a placeholder string, not a real token. Real JWT verification arrives with the backend.
- The token is stored in localStorage, which is fine for development. Consider httpOnly cookies for production.
- Frontend role checks are only for convenience. The backend authorization middleware will be the real security boundary.
