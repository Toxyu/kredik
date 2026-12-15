# Testing

## Automated

```bash
npm run test
npm run build
grep -RniE 'loopback-host' --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.next .
```

## Supabase RLS

Paste `supabase/migrations/0001_init.sql` and `supabase/migrations/0002_seed.sql` in the Supabase SQL Editor. Then execute `supabase/tests/rls_test.sql` with a database role that can create test users. It proves User A cannot see User B's loan.

## Manual QA

1. Register a real Supabase user and confirm the profile trigger creates exactly one profile.
2. Confirm email, log in, refresh, and verify the session persists.
3. Try direct access to another user's loan URL or API query and expect denial.
4. Submit a Civil Servant loan that violates 1/3 and expect a backend rejection.
5. Submit and apply a payment twice with the same idempotency key and expect no duplicate allocation.
