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

- App shell and routing foundation
- Design tokens / global SCSS
- API client + health check against the backend
- AuthProvider with Supabase session persistence (`onAuthStateChange`)
- After login/signup: `POST /api/v1/auth/bootstrap`; session restore uses `GET /api/v1/auth/me` (falls back to bootstrap)
- Pages: `/login`, `/signup`, `/forgot-password`, `/logout`
- Guards: signed-out → `/login`; signed-in without owned gym → `/onboarding`; with gym → `/`
- Access token auto-attached on API requests

Gym onboarding form and dashboard shell follow in the next milestone.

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

## Run

```bash
npm run dev
```

Open http://127.0.0.1:5173

With the backend running on port 8000, sign up / sign in, then you should land on onboarding (until a gym is created) or the foundation status page.

## Scripts

- `npm run dev` — Vite development server
- `npm run build` — production build
- `npm run lint` — oxlint
- `npm run format` — Prettier
