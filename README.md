# JAZBA-Frontend

React frontend for **JAZBA by RUVIQ** — gym management SaaS.

This repository is independent of `JAZBA-Backend`. It calls FastAPI over HTTPS/HTTP and never connects directly to PostgreSQL.

## Stack

- React + Vite + TypeScript
- SCSS/Sass
- React Router
- Typed API client
- Supabase JS client (public anon key only)

## Current scope (Phase 1 identity)

- AuthProvider with Supabase session persistence (`onAuthStateChange`)
- After login/signup: `POST /api/v1/auth/bootstrap`; session restore uses `GET /api/v1/auth/me`
- Pages: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/logout`
- Password recovery: reset email redirects to `/reset-password`; `PASSWORD_RECOVERY` forces the set-password form before the dashboard
- Guards: signed-out → `/login`; recovery → `/reset-password`; signed-in without owned gym → `/onboarding`; with gym → `/`
- Gym onboarding form → `POST /api/v1/gyms/` then dashboard
- Dashboard shell with gym name / role; foundation health at `/system`
- Access token auto-attached on API requests

## Setup

```bash
cd JAZBA-Frontend
npm install
cp .env.example .env
```

`.env` must include:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Trim spaces around values. Never add the service-role key or database credentials.

In Supabase Dashboard → **Authentication → URL Configuration**, allow:

- Site URL: `http://127.0.0.1:5173`
- Redirect URLs: `http://127.0.0.1:5173/**` (or at least `/reset-password` and `/login`)

## Run

```bash
npm run dev
```

Open http://127.0.0.1:5173

With the backend running on port 8000: sign up → bootstrap → onboarding → create gym → dashboard → sign out → sign in (me/bootstrap restore).

## Phase 1 verification checklist

- [ ] Signup creates a Supabase session and lands on `/onboarding` when no owned gym exists
- [ ] Creating a gym via the form calls `POST /api/v1/gyms/` then shows the dashboard with gym name/role
- [ ] Logout clears the session; login restores via `GET /api/v1/auth/me` (or bootstrap fallback)
- [ ] `/system` shows API health; never put the service-role key in frontend env
- [ ] Cross-gym access against another gym id returns `403 TENANT_ACCESS_DENIED` from the API
- [ ] Forgot password email opens `/reset-password` and requires a new password before the dashboard

**Automation:** do not drive `/signup` or `/forgot-password` in automated tests (those can send Supabase Auth email). Backend suites use local JWTs or Admin-created users only.

## Scripts

- `npm run dev` — Vite development server
- `npm run build` — production build
- `npm run lint` — oxlint
- `npm run format` — Prettier
