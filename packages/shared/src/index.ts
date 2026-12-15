export type LoanProductCode =
  | "CIVIL_SERVANT"
  | "SALARY_ADVANCE"
  | "SME"
  | "ASSET_FINANCE"
  | "AGRI"
  | "EMERGENCY";

export type LoanStatus =
  | "DRAFT"
  | "PENDING"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "DISBURSED"
  | "ACTIVE"
  | "COMPLETED"
  | "DEFAULTED"
  | "REJECTED";

export interface LoanProduct {
  code: LoanProductCode;
  name: string;
  description: string;
  minAmount: number;
  maxAmount: number;
  annualRate: number;
  processingFeeRate: number;
  minMonths: number;
  maxMonths: number;
  requirements: string[];
}

export interface LoanQuote {
  principal: number;
  monthlyPayment: number;
  totalInterest: number;
  processingFee: number;
  totalPayable: number;
}

export const LOAN_PRODUCTS: LoanProduct[] = [
  {
    code: "CIVIL_SERVANT",
    name: "Civil Servant Checkoff",
    description: "Predictable repayments through your employer payroll.",
    minAmount: 20_000,
    maxAmount: 2_000_000,
    annualRate: 0.18,
    processingFeeRate: 0.02,
    minMonths: 3,
    maxMonths: 72,
    requirements: ["National ID", "Latest payslip", "Employer and payroll number"],
  },
  {
    code: "SALARY_ADVANCE",
    name: "Salary Advance",
    description: "A short-term advance for the moments before payday.",
    minAmount: 1_000,
    maxAmount: 100_000,
    annualRate: 0.24,
    processingFeeRate: 0.03,
    minMonths: 1,
    maxMonths: 1,
    requirements: ["National ID", "Recent payslip or bank statement"],
  },
  {
    code: "SME",
    name: "Biashara SME Loan",
    description: "Flexible growth capital for Kenyan traders and businesses.",
    minAmount: 10_000,
    maxAmount: 5_000_000,
    annualRate: 0.2,
    processingFeeRate: 0.025,
    minMonths: 6,
    maxMonths: 36,
    requirements: ["National ID", "6 months bank statements", "Business permit"],
  },
  {
    code: "ASSET_FINANCE",
    name: "Asset & Logbook Finance",
    description: "Finance a business vehicle or unlock value in your logbook.",
    minAmount: 50_000,
    maxAmount: 5_000_000,
    annualRate: 0.22,
    processingFeeRate: 0.03,
    minMonths: 6,
    maxMonths: 48,
    requirements: ["National ID", "Vehicle logbook", "Vehicle valuation"],
  },
  {
    code: "AGRI",
    name: "Msimu Agri Loan",
    description: "Seasonal finance for seeds, inputs and harvest-time plans.",
    minAmount: 10_000,
    maxAmount: 1_500_000,
    annualRate: 0.16,
    processingFeeRate: 0.02,
    minMonths: 3,
    maxMonths: 24,
    requirements: ["National ID", "Farm or lease details", "Seasonal cash-flow plan"],
  },
  {
    code: "EMERGENCY",
    name: "Emergency Loan",
    description: "A small, short-term cushion for an unexpected expense.",
    minAmount: 1_000,
    maxAmount: 50_000,
    annualRate: 0.24,
    processingFeeRate: 0.025,
    minMonths: 1,
    maxMonths: 3,
    requirements: ["National ID", "Recent account activity"],
  },
];

export function calculateReducingBalanceLoan(
  principal: number,
  annualRate: number,
  months: number,
  processingFeeRate = 0,
): LoanQuote {
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new Error("Loan amount must be greater than zero.");
  }
  if (!Number.isFinite(months) || !Number.isInteger(months) || months < 1) {
    throw new Error("Tenure must be a positive whole number of months.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 1) {
    throw new Error("Annual interest rate must be between 0 and 100%.");
  }
  if (!Number.isFinite(processingFeeRate) || processingFeeRate < 0 || processingFeeRate > 1) {
    throw new Error("Processing fee rate must be between 0 and 100%.");
  }

  const monthlyRate = annualRate / 12;
  const payment =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate * (1 + monthlyRate) ** months) /
        ((1 + monthlyRate) ** months - 1);
  const totalPayable = payment * months;
  const processingFee = principal * processingFeeRate;

  return {
    principal,
    monthlyPayment: Math.round(payment * 100) / 100,
    totalInterest: Math.round((totalPayable - principal) * 100) / 100,
    processingFee: Math.round(processingFee * 100) / 100,
    totalPayable: Math.round((totalPayable + processingFee) * 100) / 100,
  };
}

export function buildRepaymentSchedule(
  principal: number,
  annualRate: number,
  months: number,
  firstDueDate = new Date(),
): Array<{ installment: number; dueDate: string; principal: number; interest: number; balance: number }> {
  const quote = calculateReducingBalanceLoan(principal, annualRate, months);
  const monthlyRate = annualRate / 12;
  let balance = principal;

  return Array.from({ length: months }, (_, index) => {
    const interest = Math.round(balance * monthlyRate * 100) / 100;
    const installmentPrincipal = Math.min(balance, Math.round((quote.monthlyPayment - interest) * 100) / 100);
    balance = Math.max(0, Math.round((balance - installmentPrincipal) * 100) / 100);
    const dueDate = new Date(firstDueDate);
    dueDate.setMonth(dueDate.getMonth() + index + 1);
    return {
      installment: index + 1,
      dueDate: dueDate.toISOString().slice(0, 10),
      principal: installmentPrincipal,
      interest,
      balance,
    };
  });
}
