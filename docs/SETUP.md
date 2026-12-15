# Local setup

## Requirements

- Node.js 20 or newer and npm
- Docker with Docker Compose

## Start the demo

1. Copy `.env.example` to `.env`. Replace both JWT secrets with separate random values of at least 32 characters and set `PII_ENCRYPTION_KEY` to a 64-character hexadecimal key. Never reuse these development values in production.
2. Run `docker compose up -d`.
3. Install dependencies with `npm install`.
4. Create the database schema with `npm run db:migrate`.
5. Seed the demo accounts with `npm run db:seed`.
6. Start both applications with `npm run dev`.

The web app is at `http://localhost:3000`; the API is at `http://localhost:4000/api`.

Demo sign-in:

- Admin: `admin@kredik.co.ke` / `Admin@123`
- Borrower: `amina.otieno@example.co.ke` / `Borrower@123`
- Borrower: `brian.kamau@example.co.ke` / `Borrower@123`

Demo credentials are predictable by design and must never be enabled in a public deployment. The seeded borrowers are marked KYC-verified to enable local loan-flow testing.
