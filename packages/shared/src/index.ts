export type LoanProductCode =
  | "CIVIL_SERVANT" | "SALARY_ADVANCE" | "SME" | "ASSET_FINANCE" | "AGRI" | "EMERGENCY";
export type LoanStatus =
  | "DRAFT" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "DISBURSED" | "ACTIVE" | "COMPLETED" | "DEFAULTED" | "REJECTED";

export interface LoanQuote {
  principal: number; monthlyPayment: number; totalInterest: number; processingFee: number; totalPayable: number;
}

/** Pure calculation only. Product terms must always be loaded from the database. */
export function calculateReducingBalanceLoan(principal: number, annualRate: number, months: number, processingFeeRate = 0): LoanQuote {
  if (!Number.isFinite(principal) || principal <= 0) throw new Error("Loan amount must be greater than zero.");
  if (!Number.isFinite(months) || !Number.isInteger(months) || months < 1) throw new Error("Tenure must be a positive whole number of months.");
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 1) throw new Error("Annual interest rate must be between 0 and 100%.");
  if (!Number.isFinite(processingFeeRate) || processingFeeRate < 0 || processingFeeRate > 1) throw new Error("Processing fee rate must be between 0 and 100%.");
  const monthlyRate = annualRate / 12;
  const payment = monthlyRate === 0 ? principal / months : (principal * monthlyRate * (1 + monthlyRate) ** months) / ((1 + monthlyRate) ** months - 1);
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

export function buildRepaymentSchedule(principal: number, annualRate: number, months: number, firstDueDate = new Date()): Array<{ installment: number; dueDate: string; principal: number; interest: number; balance: number }> {
  const quote = calculateReducingBalanceLoan(principal, annualRate, months);
  const monthlyRate = annualRate / 12;
  let balance = principal;
  return Array.from({ length: months }, (_, index) => {
    const interest = Math.round(balance * monthlyRate * 100) / 100;
    const installmentPrincipal = Math.min(balance, Math.round((quote.monthlyPayment - interest) * 100) / 100);
    balance = Math.max(0, Math.round((balance - installmentPrincipal) * 100) / 100);
    const dueDate = new Date(firstDueDate);
    dueDate.setMonth(dueDate.getMonth() + index + 1);
    return { installment: index + 1, dueDate: dueDate.toISOString().slice(0, 10), principal: installmentPrincipal, interest, balance };
  });
}
