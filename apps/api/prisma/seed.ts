import { PrismaClient } from "@prisma/client";

/**
 * Deliberately does not create sample borrowers, default administrators,
 * demo credentials, or example loan balances. Real account creation belongs
 * to Supabase Auth and real product terms must be approved and entered through
 * the controlled product-management workflow.
 */
const prisma = new PrismaClient();

async function main() {
  const productCount = await prisma.loanProduct.count();
  console.info(`KREDIK seed check: ${productCount} configured loan products found. No users or financial records were created.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
