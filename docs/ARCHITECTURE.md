# Architecture

```mermaid
flowchart LR
  Browser -->|Supabase Auth JWT| Middleware
  Middleware -->|Cookie refresh| NextApp[Next.js App Router]
  NextApp -->|Anon key + RLS| Postgres[Supabase Postgres]
  NextApp -->|RPC transaction| Postgres
  Postgres --> Storage[Private KYC bucket]
  Postgres --> Audit[Audit logs]
```

## System invariants

- Authentication exists only through a valid Supabase Auth JWT.
- Authorization uses `auth.uid()` and database `profiles.role`; frontend role fields are never trusted.
- Monetary values are integer cents and money-moving RPCs execute atomically.
- Payment allocation is Fees, Penalty, Interest, Principal.
- Civil Servant Checkoff applications reject if post-deduction net pay is below basic pay / 3.
- Every loan, payment, KYC, and role state change has an audit record.
