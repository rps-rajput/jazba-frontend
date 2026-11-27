# JAZBA-Frontend

React frontend for **JAZBA by RUVIQ** — gym management SaaS.

This repository is independent of `JAZBA-Backend`. It calls FastAPI over HTTPS/HTTP and never connects directly to PostgreSQL.

## Stack

- React + Vite + TypeScript
- SCSS/Sass
- React Router
- Typed API client
- Supabase JS client (public anon key only)

## Current scope

### Phase 1 — identity (complete)
- AuthProvider with Supabase session persistence (`onAuthStateChange`)
- After login/signup: `POST /api/v1/auth/bootstrap`; session restore uses `GET /api/v1/auth/me`
- Pages: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/logout`
- Guards: signed-out → `/login`; recovery → `/reset-password`; no owned gym → `/onboarding`; with gym → `/`
- Gym onboarding → dashboard shell; foundation health at `/system`

### Phase 2a — members / plans / memberships (complete on `phase-2`)
- `/plans` — list / create / edit membership plans (owner write)
- `/members` — search, filters (incl. without active membership), register (name + phone)
- `/members/:id` — profile, current membership, history; activate/deactivate
- `/members/:id/enroll` — enroll/renew with overlap confirmation panel
- Dashboard — non-financial member metrics with deep-links to filtered lists

### Phase 2 Payments (complete on `phase-2`)
- `/payments/dues` — outstanding memberships (inactive included)
- `/payments/history` — filters + receipt links; owner reverse
- `/payments/:id/receipt` — printable receipt
- Member detail — record payment (inactive OK), payment history, owner reverse
- Dashboard — collections + outstanding tiles with deep links

### Phase 3A — QR attendance (complete on `phase-3a-attendance`)
- Public `/check-in/:token` (no staff auth header) — Member ID + IN/OUT
- `/attendance` — day metrics, filters, history, manual punch, edit, owner void
- `/attendance/reports` — day/week/month trends
- `/attendance/qr` — owner QR render/copy/print/regenerate
- Member detail — attendance summary + recent punches
- Dashboard — visitors / inside / punches tiles
- Vitest: `npm test`

Completion records:
- `jazba_documentation/06-DELIVERY/PHASE_2A_MEMBERS_COMPLETION.md`
- `jazba_documentation/06-DELIVERY/PHASE_2_PAYMENTS_COMPLETION.md`
- `jazba_documentation/06-DELIVERY/PHASE_3A_ATTENDANCE_COMPLETION.md`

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

- Site URL: `http://127.0.0.1:5173` (not `http://localhost:3000` — that is the Supabase default and breaks invite/reset emails)
- Redirect URLs:
  - `http://127.0.0.1:5173/**`
  - `http://localhost:5173/**`
  - at least `/accept-invite`, `/reset-password`, `/login`

## Run

```bash
npm run dev
```

Open http://127.0.0.1:5173

With the backend on port 8000 (Alembic head including `20261126_0005` and attendance secrets configured): sign up → onboarding → create gym → plans → members → enroll → record payment → attendance QR → public check-in → dues/dashboard.

## Verification checklist

### Phase 1
- [ ] Signup lands on `/onboarding` when no owned gym exists
- [ ] Creating a gym shows the dashboard with gym name/role
- [ ] Logout / login restores via `GET /api/v1/auth/me`
- [ ] `/system` shows API health; never put the service-role key in frontend env
- [ ] Forgot password opens `/reset-password` before the dashboard

### Phase 2a
- [ ] Owner can create/edit plans; employee can list plans and enroll
- [ ] Register member with name + phone only; duplicate phone shows a non-blocking warning
- [ ] Member detail shows history; inactive members cannot enroll
- [ ] Enroll with overlapping active membership shows confirmation list, then succeeds with confirm
- [ ] Dashboard metrics match filtered `/members?membership_filter=…` lists
- [ ] `npm run build` succeeds

### Phase 2 Payments
- [ ] Record partial then full payment from member detail; receipt print works
- [ ] Inactive member with outstanding can still record payment; enroll remains blocked
- [ ] Dues list shows outstanding rows; dashboard collection/outstanding tiles deep-link
- [ ] Owner can reverse with reason; employee cannot
- [ ] `npm run build` succeeds

### Phase 3A Attendance
- [ ] Owner opens `/attendance/qr`, copies link, opens `/check-in/:token` on a phone-sized viewport
- [ ] Public punch IN then duplicate; OUT; invalid member ID; membership inactive messaging
- [ ] Staff manual punch + edit with reason; employee cannot void; owner void + replacement
- [ ] Currently inside respects noon shift boundary; reports load day/week/month
- [ ] Dashboard attendance tiles and member detail attendance section populate
- [ ] `npm test` and `npm run build` succeed

**Automation:** do not drive `/signup` or `/forgot-password` in automated tests (those can send Supabase Auth email). Backend suites use local JWTs or Admin-created users only.

## Scripts

- `npm run dev` — Vite development server
- `npm run build` — production build
- `npm run test` — Vitest
- `npm run lint` — oxlint
- `npm run format` — Prettier
