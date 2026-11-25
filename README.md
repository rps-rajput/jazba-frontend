# JAZBA-Frontend

React frontend for **JAZBA by RUVIQ** — gym management SaaS.

This repository is independent of `JAZBA-Backend`. It calls FastAPI over HTTPS/HTTP and never connects directly to PostgreSQL.

## Stack

- React + Vite + TypeScript
- SCSS/Sass
- React Router
- Typed API client
- Supabase JS client (public anon key only)

## Phase 0 scope

- App shell and routing foundation
- Design tokens / global SCSS
- API client + health check against the backend
- Supabase env placeholders (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`)

No business screens yet.

## Setup

```bash
cd JAZBA-Frontend
npm install
cp .env.example .env
```

`.env` must include at least:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Add Supabase URL + anon key after the jazba-dev project is created. Never add the service-role key.

## Run

```bash
npm run dev
```

Open http://127.0.0.1:5173

With the backend running on port 8000, the foundation page shows API health status.

## Scripts

- `npm run dev` — Vite development server
- `npm run build` — production build
- `npm run lint` — oxlint
- `npm run format` — Prettier
