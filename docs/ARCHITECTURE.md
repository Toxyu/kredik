# Architecture

```mermaid
flowchart LR
  Browser -->|Supabase Auth session| Middleware
  Middleware -->|Session validation/refresh| NextApp[Next.js App Router]
  NextApp -->|User access token| API[NestJS API]
  API -->|Validate token and read role| SupabaseAuth[Supabase Auth + profiles]
  API -->|Business records| Prisma[Prisma/PostgreSQL]
  NextApp -->|RLS-protected reads| SupabaseDB[Supabase PostgreSQL]
  SupabaseDB --> Storage[Private KYC bucket]
  SupabaseDB --> Audit[Supabase audit logs]
```

## System boundaries

- Supabase Auth is the authoritative identity provider. `profiles.role` is database-controlled; the API does not trust a role supplied by the browser.
- The NestJS API validates Supabase access tokens and maps the Supabase UUID to the Prisma `User` record. The API requires `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
- Prisma migrations and Supabase SQL migrations are separate histories. `npm run db:deploy` applies only Prisma migrations.
- The web app submits loan applications through the NestJS API. The Supabase loan RPC remains guarded as a database boundary and is covered by the RLS test script.
- Simulated disbursement and repayment are disabled in production. No live payment provider, callback verification, or double-entry ledger is implemented.
- KYC data submitted through the API is encrypted, but a submission remains pending until authorized review. Secure document upload and external identity verification are not implemented.

## Financial invariants

- API loan applications independently enforce product limits, consent, KYC status and affordability.
- Loan application creation is transactional and uses an idempotency key.
- The Supabase loan RPC also requires a verified profile and accepted terms; direct borrower inserts are revoked.
- The unsafe Supabase payment-completion RPC and direct borrower payment writes are removed by migration.
- These controls have not been verified against a live/staging database. Apply migrations to staging and run database tests before production use.
