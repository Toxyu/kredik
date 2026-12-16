# Security status and deployment boundary

## Implemented in this demonstration

- Supabase Auth is the authoritative login provider. The API verifies bearer tokens with Supabase Auth and synchronizes user IDs into Prisma.
- Request DTOs are validated, unknown fields are rejected, and Prisma parameterizes database access.
- Role checks run in the API, not only in the UI.
- National ID and KRA PIN values are AES-256-GCM encrypted before database persistence. Configure a 32-byte hexadecimal `PII_ENCRYPTION_KEY`.
- Login, KYC submission, repayment, loan application and disbursement have endpoint-level throttles; the current throttler store is process-local.
- Loan applications use a unique idempotency key and a database transaction.
- Simulated disbursement and repayment are disabled in production and require `ENABLE_SIMULATED_FINANCIALS=true` outside production.
- Helmet, a CORS origin allowlist, and HTTPS enforcement in production are enabled.
- Login, KYC, application, review, disbursement and payment actions write audit records.
- Supabase migration `0003_production_invariants.sql` records consent, requires verified KYC and application consent for the loan RPC, removes direct borrower financial writes, and drops the unsafe payment RPC.

## Not production-ready

This repository is a software demonstration, not a licensed Kenyan financial institution. Do not collect real borrower data or move real funds with it. Before any pilot, obtain legal, compliance, CBK, data-protection and security reviews.

- Configure and verify Supabase SMTP, allowed callback URLs, email confirmation, minimum password length and leaked-password protections in an isolated staging project.
- Add verified phone lifecycle, shared distributed rate limits, session/device management and operational recovery controls.
- Build secure document upload with S3-compatible private storage, malware scanning, retention controls and signed access URLs. Current KYC photo references are demo metadata only.
- Add real Daraja STK/C2B/B2C clients, callback endpoints with Safaricom signature/ownership validation, reconciliation and settlement controls. No callback route or live funds integration exists yet.
- Add production ledger/accounting controls, payment reversals, reconciliation, double-entry accounting, interest accrual, fee allocation, delinquency and collections policy.
- Implement Redis/BullMQ workflows, savings/wallet ledger, notification templates/providers, PDF statements, admin reporting, data deletion workflow and robust authorization review.
- Add encryption key rotation, backups, disaster recovery, monitoring, alerting, secrets manager, TLS termination and independent penetration testing.
- Replace mock credit scoring and CRB checks with lawful, consent-based integrations and documented affordability/fair-lending decisions.

The API host and Supabase project are not linked to a verified staging or production deployment in this work. The new Prisma and Supabase migrations have not been applied to any database.

Demo database seed accounts contain predictable credentials and must never be enabled in a public deployment. Do not enter real identity or financial data until the missing document verification, payment settlement, ledger, and operational controls are implemented and independently reviewed.
