# API overview

All endpoints are under `/api`. The NestJS application validates DTOs globally, rejects unknown request properties, enables Helmet, and allows credentialed CORS only from `WEB_ORIGIN`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public, rate-limited | Create a borrower account |
| POST | `/auth/login` | Public, rate-limited | Set access (15 min) and refresh (7 day) HttpOnly cookies |
| POST | `/auth/refresh` | Refresh cookie | Rotate the cookie pair |
| POST | `/auth/logout` | Public | Clear auth cookies |
| GET | `/users/me` | Signed in | Read the caller's non-sensitive profile |
| GET | `/loans/products` | Public | List active seeded loan products |
| POST | `/kyc/submit` | Signed in, rate-limited | Encrypt identity values and submit demo KYC |
| POST | `/loans` | Signed in | Apply for a loan and generate an estimate/schedule |
| GET | `/loans/mine` | Signed in | List the caller's applications and schedules |
| GET | `/users/admin/kyc` | Staff | List pending KYC reviews |
| POST | `/kyc/:id/review` | Staff | Verify or reject pending KYC |
| GET | `/loans/admin/queue` | Staff | List pending and approved applications |
| POST | `/loans/:id/review` | Staff | Approve or reject a pending loan |
| POST | `/loans/:id/disburse` | Admin | Record an idempotent simulated disbursement |
| POST | `/loans/:id/repay` | Signed in, rate-limited | Record a simulated repayment |
| GET | `/payments/mine` | Signed in | List caller's payment records |

Cookie-authenticated state-changing requests must include `X-Requested-With: KREDIK`; cookies use `SameSite=Strict`. Set HTTPS in production; the API rejects insecure requests when `NODE_ENV=production`.

The loan calculator and schedule use the shared reducing-balance implementation. Disbursement and repayment execution are not exposed as working API operations: the service returns `503 Service Unavailable` for those actions so no money movement or false payment record can occur. This API surface is a demo contract, not a complete banking integration.
