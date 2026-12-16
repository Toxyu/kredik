# Production deployment

## Architecture

- Vercel hosts the Next.js web app; a separate Node.js host runs the NestJS API.
- Supabase Auth is the authoritative identity provider. The API validates Supabase access tokens and maps the protected Supabase profile into the Prisma user table.
- The web app uses Supabase for authentication and the NestJS API for profile, KYC, loan, and payment-history operations.
- Prisma migrations and `supabase/migrations` manage separate tables in PostgreSQL. They are separate migration histories and must be applied and verified separately.

This repository does not connect external accounts or create cloud resources. No production deployment or database migration was performed as part of this work.

## GitHub and Vercel

The workflow at `.github/workflows/ci.yml` runs lint, API tests, and production builds for pull requests and pushes to `main`. Require pull requests and passing CI before merging. Work on `feat/phd-kredik`; never push directly to `main`.

Set the Vercel root directory to `apps/web` and use the Next.js framework preset. Configure these build-time environment variables:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key |
| `NEXT_PUBLIC_API_URL` | HTTPS API origin, including `/api` |

`NEXT_PUBLIC_*` values are included in browser bundles. Never put the service-role key, database URLs, PII key, payment credentials, or other secrets in them.

## Supabase Auth configuration

Use an isolated staging Supabase project for testing. Configure its Auth site URL and redirect allowlist to include the web origin's `/auth/callback` route for email confirmation and password recovery. Configure a trusted SMTP sender, enable email confirmation, and set a minimum password length and leaked-password protections consistent with the registration UI. Confirm the email template uses Supabase's confirmation link.

The default profile trigger assigns the borrower role and records registration consent. Admin and loan-officer roles must be assigned through a trusted administrative process; users cannot select their own role. Phone number format is validated, but phone ownership verification is not implemented.

## NestJS API host

Use Node.js 20, install from the repository root with `npm ci`, build with `npm run build -w @kredik/shared && npm run build -w @kredik/api`, and start with `npm run start -w @kredik/api`. Set the service's working directory to the repository root.

Configure these server-side environment variables:

| Variable | Production value |
| --- | --- |
| `DATABASE_URL` | Supabase pooled PostgreSQL connection string for API traffic |
| `DIRECT_URL` | Supabase direct/session-pooler connection string for Prisma migrations |
| `SUPABASE_URL` | Same Supabase project URL used by the web app |
| `SUPABASE_ANON_KEY` | Supabase publishable/anon key used to validate user sessions and read caller profiles |
| `PII_ENCRYPTION_KEY` | Unique 32-byte key represented as 64 hexadecimal characters |
| `WEB_ORIGIN` | Exact HTTPS web origin, without a path |
| `NODE_ENV` | `production` |
| `API_PORT` | Port provided by the API host |
| `ENABLE_SIMULATED_FINANCIALS` | `false` |

Do not configure the Supabase service-role key in the browser or API unless a future server-side integration specifically requires it. Replacing the PII encryption key without re-encrypting existing values makes them unreadable.

## Database release steps

Prisma migrations and Supabase SQL migrations are not interchangeable:

1. Apply Prisma migrations to an isolated staging database with `npm run db:deploy`.
2. Apply the versioned Supabase SQL migrations to an isolated staging Supabase project using the Supabase CLI or the reviewed SQL migration workflow.
3. Verify both migration histories and run the RLS tests before production approval.
4. Back up production and obtain explicit approval before applying either migration history to production.

`npm run db:deploy` applies only Prisma migrations; it does not apply `supabase/migrations`. No migration was applied to the supplied Supabase project, and this work did not verify its live schema.

## Release checklist and current blockers

- CI passes on the exact commit to be released.
- Supabase Auth email settings and callback URLs work in staging.
- Both migration histories have been applied and verified in staging.
- RLS isolation, role authorization, and API bearer-token verification pass integration tests.
- A real payment provider, verified settlement callbacks, reversals, reconciliation, and ledger controls exist before handling funds.
- Production API and Vercel environments are set separately from Preview.
- A production deployment is verified from its runtime logs and non-destructive authenticated checks.

This application is not production-ready or a licensed financial service. Email delivery, KYC document verification, live payment settlement, double-entry ledger controls, and regulatory/operational review remain necessary.
