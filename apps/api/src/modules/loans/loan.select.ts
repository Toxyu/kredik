import { Prisma } from "@prisma/client";

/**
 * Allowlist of Loan columns that may leave the API. Encrypted contact columns are
 * deliberately absent; a new column stays private until it is added here.
 */
export const PUBLIC_LOAN_SELECT = {
  id: true,
  userId: true,
  productId: true,
  status: true,
  principal: true,
  annualRate: true,
  processingFee: true,
  insuranceFee: true,
  exciseDuty: true,
  tenureMonths: true,
  monthlyPayment: true,
  purpose: true,
  termsAcceptedAt: true,
  contactsConsentAt: true,
  employer: true,
  payrollNumber: true,
  netSalary: true,
  basicSalary: true,
  creditScore: true,
  idempotencyKey: true,
  reviewedById: true,
  reviewedAt: true,
  officerNote: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.LoanSelect;
