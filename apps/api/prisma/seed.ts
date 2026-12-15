import { PrismaClient, UserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";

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

  const passwordHash = await bcrypt.hash("Admin@123", 12);
  await prisma.user.upsert({
    where: { email: "admin@kredik.co.ke" },
    update: {},
    create: {
      email: "admin@kredik.co.ke",
      phone: "+254700000001",
      passwordHash,
      firstName: "Kredik",
      lastName: "Administrator",
      role: UserRole.ADMIN,
      kycStatus: "VERIFIED",
      creditScore: 900,
    },
  });

  const borrowerHash = await bcrypt.hash("Borrower@123", 12);
  for (const borrower of [
    { email: "amina.otieno@example.co.ke", phone: "+254712345678", firstName: "Amina", lastName: "Otieno", monthlyIncome: 85000, employmentYears: 6, creditScore: 782 },
    { email: "brian.kamau@example.co.ke", phone: "+254723456789", firstName: "Brian", lastName: "Kamau", monthlyIncome: 54000, employmentYears: 3, creditScore: 648 },
  ]) {
    await prisma.user.upsert({
      where: { email: borrower.email },
      update: {},
      create: {
        ...borrower,
        passwordHash: borrowerHash,
        role: UserRole.BORROWER,
        kycStatus: "VERIFIED",
        consentAt: new Date(),
        monthlyIncome: borrower.monthlyIncome,
      },
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
