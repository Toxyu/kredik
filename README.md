# KREDIK

KREDIK is a Kenyan lending and microfinance web-app demonstration built with Next.js 15, NestJS, PostgreSQL, Prisma and Tailwind CSS. Next.js 15 is used instead of the requested Next.js 14 because current advisories affect the entire 14.x line. It demonstrates account creation, KYC submission, a reducing-balance calculator, a loan application, staff review and repayment-schedule estimates. Payment execution is disabled; no M-Pesa funds are moved.

> **Demo only:** This is not a CBK-licensed lender or deposit-taking institution. The payment screens simulate records only; no real funds move. Do not use real identity or financial data.

## Run locally

See [docs/SETUP.md](./docs/SETUP.md) for environment setup and demo login details.

Quick start:

```bash
cp .env.example .env
# Replace the placeholder JWT and PII keys in .env with locally generated values.
docker compose up -d
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Web: http://localhost:3000 · API: http://localhost:4000/api

## Product and flow coverage

- Marketing home with Kenyan KES loan calculator, checkoff, salary advance and SME products.
- Account registration/login, HttpOnly cookie JWT sessions, profile and encrypted KYC submission.
- Loan application, product bounds, reducing-balance installment, civil-servant one-third affordability check; credit-bureau scoring is not integrated.
- Staff KYC and loan decisions, repayment schedule generation, and transaction-history views. Disbursement and repayment execution are deliberately disabled until a verified payment provider, callbacks and reconciliation controls are implemented.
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

**Done:** demo borrower/admin experience, seed data, KYC encryption path, loan calculator and fee/tax quote, loan application, staff approval, repayment-schedule generation, API role guards and basic audits.

**Mocked or not enabled:** Daraja STK/C2B/B2C and verified callbacks, disbursement and repayment execution, OTP, real document uploads/scanning, credit bureau, savings wallet, Redis-backed jobs/rate limits, notifications and portfolio reports.

**Needed to go live:** legal/CBK and Data Protection Act readiness, security and lending-policy reviews, production secrets and infrastructure, Safaricom Daraja approval/credentials, messaging and document-storage providers, and ledger/reconciliation, monitoring and operational controls. Credentials alone are not sufficient for production.
