# Security status and deployment boundary

## Implemented in this demonstration

- Password hashes use bcrypt with 12 rounds.
- Access and refresh JWT cookies are HttpOnly, SameSite Strict, and Secure in production; secrets are required from environment configuration.
- Request DTOs are validated, unknown fields are rejected, and Prisma parameterizes database access.
- Role checks run in the API, not only in the UI.
- National ID and KRA PIN values are AES-256-GCM encrypted before database persistence. Configure a 32-byte hexadecimal `PII_ENCRYPTION_KEY`.
- Login, KYC submission and loan application have endpoint-level throttles; the current throttler store is process-local. Disabled payment-action routes also reject execution.
- Loan application review transitions use Prisma transactions and audit records. Disbursement and repayment execution are explicitly disabled; their service methods return `503 Service Unavailable` and do not create payment records or move funds.
- Helmet, a credentialed CORS origin allowlist, HTTPS enforcement in production, cookie same-site restrictions and a custom request header are enabled.
- Login, KYC, application and review actions write audit records. Payment execution is disabled and therefore creates no payment audit or transaction records.

## Not production-ready

This repository is a software demonstration, not a licensed Kenyan financial institution. Do not collect real borrower data or move real funds with it. Before any pilot, obtain legal, compliance, CBK, data-protection and security reviews.

- Replace process-local throttling with shared Redis-backed limits, including distributed OTP attempts and account lockout controls.
- Add SMS/email OTP delivery, verified phone/email lifecycle, password recovery, refresh-token revocation and session/device management.
- Build secure document upload with S3-compatible private storage, malware scanning, retention controls and signed access URLs. Current KYC photo references are demo metadata only.
- Add real Daraja STK/C2B/B2C clients, callback endpoints with Safaricom signature/ownership validation, reconciliation and settlement controls. No callback route or live funds integration exists yet.
- Add production ledger/accounting controls, payment reversals, reconciliation, double-entry accounting, interest accrual, fee allocation, delinquency and collections policy.
- Implement Redis/BullMQ workflows, savings/wallet ledger, notification templates/providers, PDF statements, admin reporting, data deletion workflow and robust authorization review.
- Add encryption key rotation, backups, disaster recovery, monitoring, alerting, secrets manager, TLS termination and independent penetration testing.
- Replace mock credit scoring and CRB checks with lawful, consent-based integrations and documented affordability/fair-lending decisions.

Demo data includes predictable credentials and must never be used outside an isolated local environment.

## Loan contact details

Next-of-kin and witness names and phones are stored AES-256-GCM encrypted. No API endpoint returns them, encrypted or decrypted; officer retrieval is unavailable until it has its own role check and per-access audit. Consent time is stored in `Loan.contactsConsentAt`.
