# KREDIK data model

The application has two separate PostgreSQL migration histories. Supabase migrations define Auth-linked profiles and RLS-protected financial tables; Prisma migrations define API business records. These histories must be reconciled and verified independently before deployment.

## Supabase SQL schema

`supabase/migrations/0001_init.sql` defines `profiles`, `loan_products`, `loans`, `repayment_schedules`, `payments`, `kyc_documents`, `audit_logs`, `notifications`, and `savings_accounts`, plus storage policies and RPCs. Supabase Auth user IDs are profile IDs. `0003_production_invariants.sql` adds consent fields, requires KYC and explicit loan-term consent, revokes borrower direct writes to loans/payments/savings, and removes the unsafe payment-completion RPC.

The web app no longer submits loan applications through the Supabase RPC; it uses the NestJS API. No provider-confirmation path is implemented for Supabase or Prisma payments.

## Prisma schema

| Model | Main fields | Notes |
| --- | --- | --- |
| `User` | Supabase UUID, email, phone, names, role, KYC status, encrypted national ID/KRA PIN, consent, credit score, income | Auth is handled by Supabase; the API synchronizes a user record on the first authenticated API request. No password hash is stored in Prisma. |
| `LoanProduct` | code, name, limits, annual rate, processing fee, tenure limits, active | Seeded by `apps/api/prisma/seed.ts`; seed creates products only. |
| `Loan` | user/product IDs, status, principal, fees, tenure, monthly payment, purpose, terms consent, affordability details, idempotency key | Transactional application and review flow. |
| `Repayment` | loan ID, installment, due date, principal/interest due and paid, fees paid | Unique `(loanId, installment)`. Real payment settlement is not integrated. |
| `Transaction` | user/loan IDs, type, status, amount, provider/reference, idempotency key, metadata | Simulated financial operations are disabled in production. |
| `AuditLog` | actor, action, entity, IP address, metadata, timestamp | Records API actions; not every listed operational event is implemented. |

Prisma models currently do not fully map the Supabase SQL tables. Supabase `0003` and Prisma `20261216000000_supabase_auth_identity` are unapplied migration files; their presence does not prove a live database has the corresponding schema.

## Incomplete capabilities

There is no double-entry ledger, real payment provider, settlement callback, payment reversal, secure KYC document upload, savings balance workflow, or notification delivery. Do not treat demo records or simulated transactions as financial records.
