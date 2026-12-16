# Verification checklist

Run the repository checks:

```bash
npm ci
npm run lint
npm test
npm run build
```

In an isolated staging Supabase project and API database, verify these manually before release:

- [ ] Registration enforces name, Kenyan phone format, email, strong password, confirmation, and consent.
- [ ] Supabase sends an email confirmation link and the `/auth/callback` exchange establishes a refreshed session.
- [ ] Invalid login uses a generic credential error; unconfirmed accounts can request a new email.
- [ ] Password reset email returns through the callback and updates the password.
- [ ] Logout revokes the Supabase session and protected routes reject the expired session.
- [ ] API bearer tokens are validated by Supabase; spoofed roles and unconfirmed sessions are rejected.
- [ ] API user synchronization maps to the matching Supabase UUID and rejects conflicting email/phone records.
- [ ] Borrowers cannot read another user's data or access staff endpoints.
- [ ] Supabase RLS isolation test passes; direct loan/payment writes and the old payment-completion RPC are unavailable.
- [ ] A loan application requires verified KYC, consent, product bounds, affordability, and an unused matching idempotency key.
- [ ] KYC submission remains pending until authorized review; no UI claims verification before review.
- [ ] Simulated disbursement and repayment fail in production and are disabled unless explicitly enabled outside production.
- [ ] API error, loading, empty, retry, and mobile states are visible and do not claim false success.

Automated tests do not create real Supabase accounts, send email, validate live RLS, call payment providers, or verify deployed infrastructure. No production or staging test is implied by a local build.
