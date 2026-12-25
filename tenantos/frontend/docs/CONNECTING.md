# Connecting the frontend to the backend

The app has two modes, chosen in `frontend/.env`:

| `VITE_USE_MOCK` | What the pages show |
|-----------------|---------------------|
| `true`  | Built-in fictional sample data. No backend needed. |
| `false` | Real data from the backend at `VITE_API_BASE_URL`. |

## Run it against the real backend

1. Start MongoDB, then in `backend`: `npm run create-admin -- --name "Your Name" --email you@company.com`, `npm run seed`, `npm run dev`.
2. In `frontend`, copy `.env.example` to `.env` (if you have not yet) and set:
   ```
   VITE_API_BASE_URL=http://localhost:5000/api
   VITE_USE_MOCK=false
   ```
3. In `frontend`: `npm run dev`, open http://localhost:5173 and sign in with the Super Admin you created.
4. Restart `npm run dev` after any change to `.env`. Vite only reads it on start-up.

The backend allows the browser origin in `FRONTEND_URL` (default `http://localhost:5173`). If you open the app on another port, set `FRONTEND_URL` in `backend/.env` to match and restart the backend.

## How the pages map to the API

| Page | Backend calls |
|------|---------------|
| Login | `POST /auth/super-admin/login`, `GET /auth/me` |
| Dashboard | `GET /super-admin/dashboard` |
| Organizations | `GET /super-admin/organizations`, `GET /super-admin/organizations/:id`, `PATCH /super-admin/organizations/:id/status` |
| User statistics | `GET /super-admin/users`, `GET /super-admin/users/stats`, `GET /super-admin/organizations` (names for the filter) |
| Analytics | `GET /super-admin/analytics` |
| Activity logs | `GET /super-admin/activity-logs` |
| Settings | `GET/PUT /super-admin/profile`, `PUT /super-admin/password`, `GET/PUT /super-admin/platform-config` |

The backend's responses are shaped for an API, and the pages were first built against sample data. `src/services/adapters.js` translates one into the other, so no page changes between the two modes. `npm test` checks the translation against real backend output stored in `tests/fixtures`.

## Still sample-only

These need backend work that is not done yet, so in live mode they show an error:

- Forgot password and reset password (no email sending yet)
- Sign in with Google or Microsoft (needs OAuth client IDs)

Email addresses cannot be changed from Settings in live mode, because the email is the sign-in identity.
