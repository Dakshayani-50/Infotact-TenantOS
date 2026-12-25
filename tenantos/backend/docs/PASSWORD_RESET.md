# Forgot / reset password

## Endpoints (no sign-in needed)

| Method | Path | Body | Reply |
|--------|------|------|-------|
| POST | `/api/auth/forgot-password` | `{ "email" }` | `200` with the same message whether or not the email has an account. `422` only for a malformed email |
| POST | `/api/auth/reset-password` | `{ "token", "password" }` | `200` password updated, `422` weak password, `400` link invalid, expired or already used |

## How it works

1. The person enters their email. If an **active** Super Admin account has that email, the server creates a random 32-byte token, stores only its **SHA-256 hash** with a 30-minute expiry (replacing any earlier link), and emails a link to `FRONTEND_URL/reset-password?token=...`.
2. The reply is identical for unknown, pending and disabled accounts, and the email is sent without waiting for it, so the form cannot be used to find out which emails are registered.
3. The link opens the reset page. Submitting a new password (8 to 72 characters, a letter and a number) finds the token by its hash and, **in one atomic database step**, sets the new password and deletes the token. A link therefore works exactly once, even if two requests arrive together.
4. A weak password is rejected before the link is used, so the person can simply try again.

Both steps are written to the activity log (never the password or the token).

## Settings (`backend/.env`)

| Variable | Meaning |
|----------|---------|
| `FRONTEND_URL` | Used to build the link. Must be where the React app runs |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Real email. Leave `SMTP_HOST` empty to skip email |
| `DEV_SHOW_RESET_LINK` | `true` also returns the link in the API reply, so the login demo works with no email. **Ignored in production** |

With no SMTP set, the link is printed in the backend terminal (development only). In production without SMTP nothing is printed, because logs are not a safe place for the link.

Gmail example (use an **App password**, not your normal password, with 2-step verification on):

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your-16-character-app-password
MAIL_FROM="TenantOS <you@gmail.com>"
```

## Try it (PowerShell, backend running, with the admin you created)

```powershell
$r = Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/auth/forgot-password -ContentType "application/json" -Body (@{ email = "you@company.com" } | ConvertTo-Json)
$r.data   # message (+ devResetLink in development)
```

Open `devResetLink` in the browser (or copy it from the backend terminal), choose a new password, then sign in with it.

## Limits

- Requests are limited per IP address (5 reset requests and 10 reset attempts per 15 minutes), counted in memory.
- Signing in tokens issued before a reset stay valid until they expire (8 hours by default).
- The "known" path does slightly more work than the "unknown" path. The difference is a few milliseconds and is not visible over a network, but it is not zero.
