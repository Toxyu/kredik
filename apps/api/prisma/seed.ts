import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const products = [
    ["CIVIL_SERVANT", "Civil Servant Checkoff", "Payroll checkoff financing for public servants.", 20000, 2000000, 0.18, 0.02, 3, 72],
    ["SALARY_ADVANCE", "Salary Advance", "A short-term advance before payday.", 1000, 100000, 0.24, 0.03, 1, 1],
    ["SME", "Biashara SME Loan", "Working capital for established Kenyan businesses.", 10000, 5000000, 0.20, 0.025, 6, 36],
    ["ASSET_FINANCE", "Asset & Logbook Finance", "Finance a business vehicle or unlock value in your logbook.", 50000, 5000000, 0.22, 0.03, 6, 48],
    ["AGRI", "Msimu Agri Loan", "Seasonal finance for seeds, inputs and harvest-time plans.", 10000, 1500000, 0.16, 0.02, 3, 24],
    ["EMERGENCY", "Emergency Loan", "A small, short-term cushion for an unexpected expense.", 1000, 50000, 0.24, 0.025, 1, 3],
  ] as const;

  for (const [code, name, description, minAmount, maxAmount, annualRate, processingFeeRate, minMonths, maxMonths] of products) {
    await prisma.loanProduct.upsert({
      where: { code },
      update: { name, description, minAmount, maxAmount, annualRate, processingFeeRate, minMonths, maxMonths },
      create: { code, name, description, minAmount, maxAmount, annualRate, processingFeeRate, minMonths, maxMonths },
    });
  }

}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
