# KREDIK

KREDIK is a Kenyan lending and microfinance web-app demonstration built with Next.js 15, NestJS, PostgreSQL, Prisma and Tailwind CSS. Next.js 15 is used instead of the requested Next.js 14 because current advisories affect the entire 14.x line. It demonstrates account creation, KYC submission, a reducing-balance calculator, a loan application, staff review, mock M-Pesa disbursement and repayment schedules.

> **Not licensed:** This repository is not CBK authorization or evidence of a live lending licence.

## Run locally

See [docs/SETUP.md](./docs/SETUP.md) for environment setup. Use an isolated non-production Supabase project for local authentication and integration testing.

Quick start:

```bash
cp .env.example .env
npm ci
npm run dev
```

The web and API run through their workspace development servers.

## Supabase setup

1. Create separate non-production and production Supabase projects.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the web app, and `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the API.
3. Configure Supabase Auth email confirmation, SMTP, password policy and the `/auth/callback` redirect allowlist.
4. Apply the versioned Supabase SQL migrations to staging and verify the RLS tests before requesting production approval.
5. Apply Prisma migrations separately; `npm run db:deploy` does not apply Supabase SQL migrations.

## Vercel deployment

Import the repository as a monorepo project and set **Root Directory** to `apps/web`, **Framework Preset** to **Next.js**, and leave the output directory at its default. The web build also builds `@kredik/shared`; Next.js serves its page routes directly, so no static-site catch-all rewrite is needed.

The web app requires `NEXT_PUBLIC_API_URL` and has no browser-local or localhost fallback. Supabase Auth is the authoritative login provider; the NestJS API verifies Supabase access tokens and maps authenticated users into Prisma. Do not use production accounts or enter real identity or financial data during development.

Vercel configuration is in [apps/web/vercel.json](./apps/web/vercel.json).
For GitHub CI, Supabase PostgreSQL, and production deployment steps, see [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

## Product and flow coverage

- Marketing home with Kenyan KES loan calculator, checkoff, salary advance and SME products.
- Account registration/login, email confirmation, password recovery, Supabase sessions and protected routes.
- Loan application, product bounds, reducing-balance installment, civil-servant one-third affordability check and mock credit score.
- Staff KYC and loan decisions, repayment schedules; simulated disbursement and repayment are disabled in production.
- Borrower dashboard, loan history, statements CSV export, support and explicit savings/demo placeholders.
- Admin review screens and API-level role authorization.

## Architecture

- `apps/web`: Next.js App Router, TypeScript, Tailwind and Framer Motion
- `apps/api`: NestJS API, class-validator DTOs, Prisma data layer and Supabase-token/RBAC guards
- `packages/shared`: loan product definitions, reducing-balance quote and schedule calculations
- `docs`: setup, API contract and security/deployment limitations

See [docs/API.md](./docs/API.md) and [docs/SECURITY.md](./docs/SECURITY.md).

## Verify

```bash
npm run build
npm test
```

## Current status

**Implemented, not yet staging-verified:** Supabase Auth flows, API token verification, KYC submission/review, loan application, role checks and an application/RLS safeguard migration.

**Unavailable or simulated:** verified phone ownership, KYC document uploads/scanning, Daraja STK/C2B/B2C and settlement callbacks, credit bureau, savings ledger, Redis-backed rate limits, notifications and portfolio reports. Simulated disbursement and repayment are non-production-only.

**Not production-ready:** no live Supabase schema or migration status was verified, no staging accounts or email delivery were tested, no API host was supplied, and provider settlement, ledger, KYC verification, regulatory, monitoring and operational controls remain incomplete. Credentials alone are not sufficient for production.
