# JAZBA — Marketing Landing Page Spec (jazba.ruviq.com)

**Status:** Implemented (2026-12-11) — `src/features/marketing/`, `src/layouts/MarketingShell.tsx`; privacy at `/privacy` follows the RUVIQ policy structure, adapted for JAZBA
**Repo:** `JAZBA-Frontend` only (no new repo, no backend change required)
**Sources:** `jazba_documentation/01-PRODUCT/JAZBA_V1_PRD.md`, `BUSINESS_RULES.md`, `02-UI-UX/DESIGN_GUIDELINES.md`, `JAZBA_V2_Plus_Roadmap.md`, current `src/app/router.tsx`

---

## 1. Goal

A single, fast, mobile-first marketing page at `https://jazba.ruviq.com/` that:

1. Explains in plain language what JAZBA does for a small gym owner.
2. Lists every **shipped** feature (V1 + Phase 3B + Phase 4 billing) — nothing from the V2+ roadmap is presented as available.
3. Shows how it works in 3–4 steps.
4. Makes the business case (why a gym should pay for it).
5. Drives three actions: **Book a demo** and **WhatsApp us** (lead capture — there is no self-signup; Super Admin creates the gym and grants the free trial) and **Login** → `/login` for existing customers.

Target reader: owner of a single-branch independent gym (initial customers in India; copy is kept region-neutral for global use), currently using a diary, notebook, Excel or memory. Often non-technical, often on a phone. Hindi/Hinglish-friendly tone is a plus.

---

## 2. URL / routing plan (the most important engineering change)

Today `/` is the **authenticated Dashboard** (`<Route index element={<DashboardPage />} />` inside `RequireAuth`), and the catch-all `*` redirects to `/`. The landing page must take `/`, so the app moves under a prefix.

### Target URL map

| URL | What | Shell |
|---|---|---|
| `/` | Marketing landing page (public) | new `MarketingShell` |
| `/login`, `/forgot-password` | unchanged | `AuthShell` |
| `/signup` | route kept in code but **not linked** from the marketing page (no self-signup) | `AuthShell` |
| `/reset-password`, `/accept-invite`, `/logout` | unchanged | `AuthShell` |
| `/check-in/:token` | unchanged — **must not move** (printed QR codes already point here) | `PublicShell` |
| `/app` | Dashboard (was `/`) | `AppShell` |
| `/members`, `/payments/*`, `/attendance/*`, `/expenses/*`, `/products/*`, `/reports`, `/plans/*`, `/billing/*`, `/settings/*`, `/onboarding` | unchanged paths | `AppShell` |
| `/platform/*` | unchanged | `PlatformLayout` |
| `/privacy`, `/terms` | new static pages (recommended) | `MarketingShell` |

Recommendation: only move the **dashboard** to `/app` (or `/dashboard`) and keep all other app paths as-is. This is the smallest change and doesn't break bookmarks or links already in use.

### Code touch-points to update

| File | Change |
|---|---|
| `src/app/router.tsx` | Add public `/` → `LandingPage`; dashboard becomes `/app`; authenticated catch-all `*` → `/app`; add a public catch-all (404 or → `/`) |
| `src/features/auth/RequireGuest.tsx:33` | Logged-in user hitting `/login` → `/app` |
| `src/features/auth/AcceptInvitePage.tsx:46` | After accept → `/app` |
| `src/features/onboarding/OnboardingPage.tsx:65` | After onboarding → `/app` |
| `src/layouts/AppShell.tsx:288` | Dashboard nav item `to="/app"` |
| `src/features/auth/LoginPage.tsx` | Post-login default redirect → `/app` (verify) |
| Any `navigate("/")` / `<Link to="/">` in app features | Audit with `grep -rn 'to="/"\|navigate("/"' src` |
| Tests (`AppShell.test.tsx`, auth tests) | Update expected paths |

Landing page behaviour for already logged-in users: show the page, but swap the header CTA to **"Go to dashboard"** (do not force-redirect — owners may want to share the link).

### Deployment / config

- `vercel.json` SPA rewrite already sends every path to `index.html` → no change needed.
- Vercel: add `jazba.ruviq.com` as a domain; DNS CNAME at the ruviq.com registrar.
- **Supabase Auth → URL Configuration:** set Site URL to `https://jazba.ruviq.com` and add redirect URLs `https://jazba.ruviq.com/reset-password`, `https://jazba.ruviq.com/accept-invite`, `https://jazba.ruviq.com/**`. (Reset uses `window.location.origin`, so it follows the domain automatically.)
- **Backend CORS:** add `https://jazba.ruviq.com` to allowed origins on the Render API.

---

## 3. Page structure (single scroll page, anchor nav)

Header (sticky): JAZBA logo · Features · How it works · Why JAZBA · Pricing · FAQ · **Login** (text) · **Book a demo** (button)

### 3.1 Hero
- **Headline:** "Run your gym, not your diary."
- **Sub:** "JAZBA helps independent gyms track members, fees, dues, attendance and expenses — from your phone. No paper. No confusion."
- **CTAs:** Book a free demo (primary) · WhatsApp us · Login (text link)
- **Trust strip:** Built for independent gyms · Your currency & time zone · Works on any phone · Your data stays private
- Visual: phone + laptop mockup of the Dashboard (use real screenshots with **demo data only** — no real member names/phones).

### 3.2 The problem (pain points)
Short cards the owner recognises:
- "Whose fee is pending this month?" — lost in the register.
- Memberships expire and nobody follows up → lost renewals.
- Cash, UPI, partial payments — hard to know what you actually collected.
- Attendance on paper is slow and gets skipped.
- No idea of the month's real expenses vs income.

### 3.3 Features (shipped only)
Group into 6 blocks, each with icon + 3–5 bullets.

**1. Members & memberships**
- Register a member in 2–3 minutes with an auto-generated Member ID.
- Monthly / quarterly / half-yearly / annual / custom plans, optional joining fee & discount.
- Renewals and upgrades keep full history — nothing overwritten.
- Filters: active, expiring soon, expired, pending payment, new, discontinued.
- Full member profile: memberships, payments, attendance.

**2. Fees, dues & receipts**
- Record full, partial or zero payment at joining — collect the rest later.
- Cash, UPI, card, bank transfer.
- Pending-fees list: who owes how much, since when.
- Instant digital receipt for every payment.
- Mistakes corrected by audited reversal — financial history is never silently deleted.

**3. WhatsApp reminders (one tap)**
- Pre-filled WhatsApp messages for pending fee, expiring soon, expired, renewal and payment confirmation.
- Editable message templates.
- Uses WhatsApp on your own phone — no extra API cost.

**4. QR attendance**
- One QR poster for your gym — members scan with their phone camera and enter their Member ID.
- No member app or login needed.
- Blocks expired members and duplicate same-day check-ins automatically.
- Manual punch for walk-ins; attendance reports.

**5. Expenses, inventory & money reports**
- Record rent, electricity, salaries, maintenance and custom categories; attach bill photos.
- Sell supplements/merchandise: products, purchases, sales, stock levels.
- Membership refunds tracked separately.
- Reports: **Cash Flow**, **Earnings** (incl. product profit) and **Inventory Value**.

**6. Owner dashboard & staff control**
- At a glance: active members, new joins, expiring in 7 days, pending fees, this month's collection, expenses, today's attendance.
- Every number clickable to the underlying list.
- Invite a staff member; you choose exactly what they can see and do (e.g. can record payments but can't see costs).
- Every important action is logged.

### 3.4 How it works (4 steps)
1. **Book a demo** — WhatsApp or email us; we set up your gym account and start your free trial.
2. **Set up plans** — add your membership plans and prices.
3. **Add members** — enroll and record what they paid.
4. **Print your QR** — stick it at the entrance; attendance starts the same day.

### 3.5 Why JAZBA — business benefits
Frame as outcomes, not features. **Do not invent statistics** — no "30% more revenue" claims until pilot data exists.
- **Collect more fees on time** — pending-fee list + one-tap reminders mean fewer forgotten dues.
- **Win more renewals** — see who expires in the next 7 days and message them before they leave.
- **Know your real numbers** — money actually collected vs money still owed, expenses and earnings each month.
- **Save hours every week** — no register, no Excel, no end-of-month calculation.
- **Stop leakage** — every payment has a receipt and an audit trail; staff see only what you allow.
- **Look professional** — digital receipts and WhatsApp messages build member trust.
- **Simple and affordable** — built for single-branch gyms, not complex accounting software.

### 3.6 Built for gyms like yours
"Made for independent gyms" — single location, owner-run, maybe one staff member. Currency, time zone and financial year configured per gym. Works on mobile and laptop.

### 3.7 Trust & security
- Each gym's data is fully isolated and private.
- Secure login (Supabase Auth), encrypted in transit.
- Data is never deleted if your trial or subscription ends.
- Bill/receipt uploads stored privately.

### 3.8 Pricing
Single plan, owner-confirmed:

| | Price |
|---|---|
| Up to 100 active members | **₹499 / month** |
| Above 100 active members | ₹499 + **₹20 per additional active member / month** |

- Example line: "150 active members → ₹499 + 50 × ₹20 = ₹1,499 / month."
- Includes all features, hosting, updates. Free trial available (activated by our team).
- "Active member" = member with a currently active membership (same definition as the dashboard), not every record ever added.
- Note: pricing is also configured in Super Admin (Platform → Plans); keep both in sync when prices change. Keep the numbers in `content.ts` only.
- CTA: Book a demo / WhatsApp us.

### 3.9 FAQ
- Do my members need to install an app? — No. They scan the gym QR with their phone camera.
- Does it send WhatsApp messages automatically? — No. JAZBA opens WhatsApp with the message ready; you tap send.
- Can I collect payments online through JAZBA? — Not yet; record cash/UPI/card payments you receive.
- Can my staff use it? — Yes, invite a staff member and control their access.
- How do I start? — Book a demo or WhatsApp us; we create your account and start your free trial.
- How much does it cost? — ₹499/month up to 100 active members, then ₹20 per extra active member.
- What happens after the trial? — Continue on the paid plan. Your data is never deleted.
- Does it work on my phone? — Yes, any modern phone browser.
- Is it accounting/GST software? — No. It shows cash flow and earnings for running your gym, not tax filing.
- Do you support multiple branches? — Currently built for single-location gyms.

### 3.10 Final CTA band
"Ready to leave the register behind?" · Book a demo · WhatsApp us · Login

### 3.11 Footer
JAZBA by RUVIQ · Features · Pricing · FAQ · Login · Privacy · Terms · Contact: WhatsApp +91 97852 36615 (`https://wa.me/919785236615?text=Hi%2C%20I%27d%20like%20a%20JAZBA%20demo`) · support@ruviq.com (`mailto:`) · © RUVIQ

---

## 4. Implementation notes

**Structure (inside JAZBA-Frontend):**
```
src/features/marketing/
  LandingPage.tsx
  LandingPage.scss
  sections/  Hero.tsx, Problems.tsx, Features.tsx, HowItWorks.tsx,
             Benefits.tsx, Pricing.tsx, Faq.tsx, FinalCta.tsx
  content.ts          # all copy in one file (easy edits / future Hindi)
src/layouts/MarketingShell.tsx (+ .scss)   # header + footer
public/marketing/     # screenshots, og-image.png
```

- **Design:** reuse tokens from `src/styles/_variables.scss` — primary `#100337`, accent `#e60b09`, secondary `#a89ad1`, neutrals. **Logo:** `JAZBA Gritty Monochrome Gym Badge.png` (project root) → copy to `public/brand/jazba-gritty-badge.png`, used in marketing header, footer, favicon/OG image. Export a compressed WebP (~200px) for the header; the source PNG is too heavy to ship as-is. No new UI library.
- **Lazy-load** the app: wrap app routes in `React.lazy` so the landing page doesn't download the whole dashboard bundle — important for first-load speed on mobile data. Also don't initialise Supabase eagerly for the landing route if avoidable.
- **SEO limitation:** this is a client-rendered Vite SPA, so the `index.html` `<title>`/meta are shared by all routes. Update `index.html` with marketing title, description, Open Graph and Twitter tags (WhatsApp link previews use these). Add `public/robots.txt` (allow `/`, disallow app paths) and `public/sitemap.xml`. If SEO becomes a priority, prerender `/` at build time (e.g. a Vite prerender plugin) — no SSR framework needed.
- **Accessibility:** semantic sections, alt text, AA contrast, keyboard-navigable FAQ accordion.
- **Language:** English only at launch; all copy lives in `content.ts` keyed so i18n (Hindi etc.) can be added later without touching components.
- **Floating WhatsApp button** (bottom-right, mobile) linking to the wa.me URL above.
- **Analytics:** optional; if added, cookie-light (e.g. Vercel Analytics) and mention in privacy page.
- **Tests:** render test for `LandingPage`; router tests for `/` (guest + logged-in), `/app`, `/check-in/:token`, unknown routes.

---

## 5. Owner decisions (2026-12-11)

| # | Topic | Decision |
|---|---|---|
| 1 | Dashboard URL | Move to `/app`; all other app paths unchanged |
| 2 | Pricing | ₹499/month up to 100 active members; +₹20 per active member above 100 |
| 3 | Signup | No self-signup. Super Admin creates gyms and grants the trial. CTAs = Book a demo + WhatsApp |
| 4 | Scope | Only shipped features; no statistics or testimonials for now |
| 5 | QR attendance | Market as-is ("scan & check in"); no caveat copy needed |
| 6 | SEO | Do the safe, non-breaking items: meta/OG tags in `index.html`, `robots.txt`, `sitemap.xml`. Prerendering optional later |
| 7 | Logo | JAZBA Gritty Monochrome Gym Badge |
| 8 | Contact | WhatsApp +91 97852 36615 · support@ruviq.com |
| 9 | Language | English now; structure for multi-language later |

### Remaining items
- **Privacy Policy & Terms** — still needed (gyms store member names/phones; DPDP Act). Placeholder pages with contact email until owner supplies text.
- **Screenshots** — demo data only.
- **Deployment checks for `/app` move** — see §5.1.

### 5.1 Deploying the `/app` move on the live Vercel site
- Vercel itself needs **no change**: `vercel.json` already rewrites every path to `index.html`, so `/app` works after a normal push.
- Supabase Auth URL config: no change needed **unless** the domain changes. Reset/invite links go to `/reset-password` and `/accept-invite`, which don't move. If `jazba.ruviq.com` is newly attached, add it to Site URL + redirect URLs.
- Backend CORS: no change for the path move; only needed if a new domain is added.
- Existing staff who bookmarked the root URL will see the landing page; header shows **Login / Go to dashboard**, so no one is stranded.
- Any invite/welcome email templates or WhatsApp messages that link to the bare domain still work (they land on the landing page → Login).

## 6. Acceptance checklist

- [ ] `/` shows landing page for guests and logged-in users; loads fast on 4G mobile.
- [ ] `/login`, `/signup`, `/check-in/:token`, `/reset-password`, `/accept-invite` work unchanged.
- [ ] Dashboard reachable at `/app`; all in-app links and post-login/onboarding redirects go there.
- [ ] Only shipped features listed; no stats or testimonials; pricing = ₹499 + ₹20/member above 100.
- [ ] No link to `/signup` anywhere on marketing; Book a demo / WhatsApp CTAs work on mobile.
- [ ] Meta/OG tags set; WhatsApp link preview looks correct.
- [ ] If domain is new: Supabase redirects + backend CORS include `jazba.ruviq.com`.
- [ ] `npm run lint`, `npm test`, `npm run build` pass.
