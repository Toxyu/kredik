# Local setup

## Requirements

- Node.js 20 or newer and npm
- Docker with Docker Compose
- A non-production Supabase project for web authentication and SQL migrations

## Start the application

1. Copy `.env.example` to `.env`. Configure local `DATABASE_URL` and `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `WEB_ORIGIN`, and `API_PORT`. Set `PII_ENCRYPTION_KEY` to a unique 64-character hexadecimal value. Do not use production credentials locally.
2. Copy `apps/web/.env.example` to `apps/web/.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_API_URL=http://localhost:4000/api`.
3. In the non-production Supabase project's Auth settings, allow the local callback URL `http://localhost:3000/auth/callback` and configure email delivery.
4. Run `docker compose up -d`.
5. Install dependencies with `npm ci`.
6. Create the local Prisma schema with `npm run db:migrate` and seed only the local database with `npm run db:seed`.
7. Start the API and web app with `npm run dev`.

Register a test user through the web app. Supabase Auth creates the identity and profile; the API synchronizes that identity into Prisma on the first authenticated API request. Seeded Prisma users are not Supabase Auth users and cannot sign in to the web app.

For local demonstrations only, simulated disbursement and repayment require `ENABLE_SIMULATED_FINANCIALS=true` in the API environment. The API refuses simulated financial operations when `NODE_ENV=production`. Never use test identities, predictable seed credentials, or simulated financial records in production.

Prisma and Supabase SQL migrations are separate. Do not link this setup to a production Supabase project. Apply Supabase migrations to a non-production project and run `supabase/tests/rls_test.sql` there before considering production use.
