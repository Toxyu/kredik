# CBK Readiness Checklist

This repository is application infrastructure, not proof of CBK licensing or DCP compliance.

## Implemented

- Supabase Auth and Postgres RLS boundaries.
- Integer-cent repayment schedule and affordability logic.
- Atomic loan and payment RPC transactions.
- Audit log records for loan and payment mutations.
- Private KYC storage policy and consent registration metadata.

## Before production

- Obtain CBK and relevant data protection approvals.
- Complete independent security, privacy, and lending-policy assessments.
- Configure real KYC, CRB, M-Pesa, reconciliation, monitoring, retention, and deletion operations.
- Run real-user Supabase RLS tests and retain signed test evidence.
- Establish incident response, complaint handling, and business continuity procedures.
