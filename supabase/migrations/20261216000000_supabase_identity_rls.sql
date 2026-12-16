-- KREDIK baseline RLS. Apply only after backup and staging validation.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Loan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Repayment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Transaction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_profile" ON "User";
CREATE POLICY "users_read_own_profile" ON "User"
  FOR SELECT USING (
    "authId" = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM "User" staff
      WHERE staff."authId" = auth.uid()::text
        AND staff.role IN ('LOAN_OFFICER', 'ADMIN', 'SUPER_ADMIN')
    )
  );

DROP POLICY IF EXISTS "loans_owner_or_staff_read" ON "Loan";
CREATE POLICY "loans_owner_or_staff_read" ON "Loan"
  FOR SELECT USING (
    "userId" = (SELECT id FROM "User" WHERE "authId" = auth.uid()::text)
    OR EXISTS (
      SELECT 1 FROM "User" staff
      WHERE staff."authId" = auth.uid()::text
        AND staff.role IN ('LOAN_OFFICER', 'ADMIN', 'SUPER_ADMIN')
    )
  );

DROP POLICY IF EXISTS "repayments_owner_or_staff_read" ON "Repayment";
CREATE POLICY "repayments_owner_or_staff_read" ON "Repayment"
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM "Loan" l
      JOIN "User" u ON u.id = l."userId"
      WHERE l.id = "Repayment"."loanId"
        AND (
          u."authId" = auth.uid()::text
          OR EXISTS (
            SELECT 1 FROM "User" staff
            WHERE staff."authId" = auth.uid()::text
              AND staff.role IN ('LOAN_OFFICER', 'ADMIN', 'SUPER_ADMIN')
          )
        )
    )
  );

DROP POLICY IF EXISTS "transactions_owner_or_staff_read" ON "Transaction";
CREATE POLICY "transactions_owner_or_staff_read" ON "Transaction"
  FOR SELECT USING (
    "userId" = (SELECT id FROM "User" WHERE "authId" = auth.uid()::text)
    OR EXISTS (
      SELECT 1 FROM "User" staff
      WHERE staff."authId" = auth.uid()::text
        AND staff.role IN ('LOAN_OFFICER', 'ADMIN', 'SUPER_ADMIN')
    )
  );

DROP POLICY IF EXISTS "audit_admin_read" ON "AuditLog";
CREATE POLICY "audit_admin_read" ON "AuditLog"
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM "User" staff
      WHERE staff."authId" = auth.uid()::text
        AND staff.role IN ('ADMIN', 'SUPER_ADMIN')
    )
  );
