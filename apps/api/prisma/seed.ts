import { PrismaClient } from "@prisma/client";

/**
 * Production-safe seed check. It deliberately creates no sample users,
 * administrator credentials, loan products, transactions or loan balances.
 * Real loan products must be reviewed and configured as database records.
 */
const prisma = new PrismaClient();
async function main() {
  const [users, products, loans, transactions] = await Promise.all([
    prisma.user.count(), prisma.loanProduct.count(), prisma.loan.count(), prisma.transaction.count(),
  ]);
  console.info("KREDIK database check:", { users, products, loans, transactions });
}
main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
