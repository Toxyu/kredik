# API overview

All endpoints are under `/api`. The NestJS application validates DTOs globally, rejects unknown request properties, and enables Helmet. Protected endpoints require a Supabase Auth access token in the `Authorization: Bearer` header. The API validates the token with Supabase Auth, reads the caller's protected profile, and synchronizes the Supabase user ID into Prisma.

The browser app requires `NEXT_PUBLIC_API_URL`; it does not fall back to a localhost or browser-local store. The web app uses Supabase Auth for registration, email confirmation, sign-in, session refresh, logout, and password recovery. There are no NestJS registration or password-login endpoints.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/users/me` | Signed in | Read the caller's non-sensitive profile |
| GET | `/loans/products` | Public | List active seeded loan products |
| POST | `/kyc/submit` | Signed in, rate-limited | Encrypt identity values and submit them for review |
| POST | `/loans` | Signed in | Apply for a loan and generate an estimate/schedule |
| GET | `/loans/mine` | Signed in | List the caller's applications and schedules |
| GET | `/users/admin/kyc` | Staff | List pending KYC reviews |
| POST | `/kyc/:id/review` | Staff | Verify or reject pending KYC |
| GET | `/loans/admin/queue` | Staff | List pending and approved applications |
| POST | `/loans/:id/review` | Staff | Approve or reject a pending loan |
| POST | `/loans/:id/disburse` | Admin | Simulated only; disabled in production |
| POST | `/loans/:id/repay` | Signed in, rate-limited | Simulated only; disabled in production |
| GET | `/payments/mine` | Signed in | List caller's payment records |

Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` on the API host, and `NEXT_PUBLIC_API_URL` in the web build. Supabase profile roles are database-controlled; the API does not accept a role from the browser. Ensure `WEB_ORIGIN` is the exact web origin.

The loan calculator and schedule use the shared reducing-balance implementation. Real disbursement and payment-provider confirmation are not implemented; simulated operations require an explicit non-production setting and are disabled in production.
