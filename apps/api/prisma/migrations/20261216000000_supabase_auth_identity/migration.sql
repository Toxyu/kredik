-- Additive, reversible Supabase identity reconciliation.
-- Existing CUID primary keys and all financial/operational foreign keys remain unchanged.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "authId" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "accountStatus" TEXT NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "User_authId_key" ON "User"("authId");

-- Match legacy profiles to Supabase Auth identities only when email is unique.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    UPDATE "User" AS u
    SET "authId" = au.id::text
    FROM auth.users AS au
    WHERE lower(u.email) = lower(au.email)
      AND u."authId" IS NULL
      AND (
        SELECT count(*)
        FROM auth.users AS duplicate
        WHERE lower(duplicate.email) = lower(au.email)
      ) = 1;
  END IF;
END $$;

-- Identity reconciliation audit; no production records are deleted or rewritten.
CREATE TABLE IF NOT EXISTS "AuthIdentityReconciliation" (
  "id" TEXT PRIMARY KEY,
  "legacyUserId" TEXT NOT NULL,
  "authId" TEXT,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "status" TEXT NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
