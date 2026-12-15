# KREDIK

KREDIK is a Kenyan lending and microfinance web-app demonstration built with Next.js 15, NestJS, PostgreSQL, Prisma and Tailwind CSS. Next.js 15 is used instead of the requested Next.js 14 because current advisories affect the entire 14.x line. It demonstrates account creation, KYC submission, a reducing-balance calculator, a loan application, staff review, mock M-Pesa disbursement and repayment schedules.

> **Not licensed:** This repository is not CBK authorization or evidence of a live lending licence.

## Run locally

See [docs/SETUP.md](./docs/SETUP.md) for environment setup and demo login details.

Quick start:

```bash
cp .env.example .env
npm install
npm run dev
```

The web and API run through their workspace development servers.

## Supabase setup

1. Create a Supabase project.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to Vercel and local `.env`.
3. Keep `SUPABASE_SERVICE_ROLE_KEY` server-side only; never prefix it with `NEXT_PUBLIC_`.
4. In Supabase SQL Editor, run `supabase/migrations/0001_init.sql`.
5. In Supabase SQL Editor, run `supabase/migrations/0002_seed.sql`.

## Vercel deployment

Import the repository as a monorepo project and set **Root Directory** to `apps/web`, **Framework Preset** to **Next.js**, and leave the output directory at its default. The web build also builds `@kredik/shared`; Next.js serves its page routes directly, so no static-site catch-all rewrite is needed.

The web app starts in local demo mode by default. This allows signup, login, KYC, loan review, demo disbursement and repayments to run without a deployed API. Demo data is stored in the browser's local storage and is not shared across browsers or devices. To use the real API, set `NEXT_PUBLIC_DEMO_MODE=false` and `NEXT_PUBLIC_API_URL` to the deployed API's `/api` URL, then configure the API's database, secrets, CORS origin and HTTPS environment separately.

Demo sign-in: `admin@kredik.co.ke` / `Admin@123`; borrower: `amina.otieno@example.co.ke` / `Borrower@123`. Do not reuse these credentials or put real financial or identity details into the demo.

Vercel configuration is in [apps/web/vercel.json](./apps/web/vercel.json).
For GitHub CI, Supabase PostgreSQL, and production deployment steps, see [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

## Product and flow coverage

- Marketing home with Kenyan KES loan calculator, checkoff, salary advance and SME products.
- Account registration/login, HttpOnly cookie JWT sessions, profile and encrypted KYC submission.
- Loan application, product bounds, reducing-balance installment, civil-servant one-third affordability check and mock credit score.
- Staff KYC and loan decisions, idempotent simulated disbursement, repayment schedule and demo repayment entry.
- Borrower dashboard, loan history, statements CSV export, support and explicit savings/demo placeholders.
- Admin review screens and API-level role authorization.

## Architecture

- `apps/web`: Next.js App Router, TypeScript, Tailwind and Framer Motion
- `apps/api`: NestJS API, class-validator DTOs, Prisma data layer and JWT/RBAC guards
- `packages/shared`: loan product definitions, reducing-balance quote and schedule calculations
- `docs`: setup, API contract and security/deployment limitations

See [docs/API.md](./docs/API.md) and [docs/SECURITY.md](./docs/SECURITY.md).

## Verify

```bash
npm run build
npm test
```

## Current status

**Done:** demo borrower/admin experience, seed data, KYC encryption path, loan calculator, loan application, staff approval, mock disbursement, repayment, API role guards and basic audits.

**Mocked or not enabled:** Daraja STK/C2B/B2C and verified callbacks, OTP, real document uploads/scanning, credit bureau, savings wallet, Redis-backed jobs/rate limits, notifications and portfolio reports.

**Needed to go live:** legal/CBK and Data Protection Act readiness, security and lending-policy reviews, production secrets and infrastructure, Safaricom Daraja approval/credentials, messaging and document-storage providers, and ledger/reconciliation, monitoring and operational controls. Credentials alone are not sufficient for production.
