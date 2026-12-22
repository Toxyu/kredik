export type LoanProductCode =
  | "CIVIL_SERVANT" | "SALARY_ADVANCE" | "SME" | "ASSET_FINANCE" | "AGRI" | "EMERGENCY";
export type LoanStatus =
  | "DRAFT" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "DISBURSED" | "ACTIVE" | "COMPLETED" | "DEFAULTED" | "REJECTED";

export interface LoanQuote {
  principal: number;
  monthlyPayment: number;
  totalInterest: number;
  processingFee: number;
  insuranceFee: number;
  exciseDuty: number;
  totalFees: number;
  netDisbursement: number;
  totalCost: number;
  totalPayable: number;
}

/** Excise duty on fees charged by digital lenders; product taxability must be reviewed. */
export const DEFAULT_DIGITAL_LENDER_EXCISE_DUTY_RATE = 0.20;

/** Pure calculation only. Product rates must always be loaded from reviewed database records.
 * Fees and applicable excise duty are shown as upfront charges, not added to instalments.
 */
export function calculateReducingBalanceLoan(
  principal: number,
  annualRate: number,
  months: number,
  processingFeeRate = 0,
  insuranceFeeRate = 0,
  exciseDutyRate = 0,
): LoanQuote {
  if (!Number.isFinite(principal) || principal <= 0) throw new Error("Loan amount must be greater than zero.");
  if (!Number.isFinite(months) || !Number.isInteger(months) || months < 1) throw new Error("Tenure must be a positive whole number of months.");
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 1) throw new Error("Annual interest rate must be between 0 and 100%.");
  for (const [label, rate] of [["Processing fee", processingFeeRate], ["Insurance fee", insuranceFeeRate], ["Excise duty", exciseDutyRate]] as const) {
    if (!Number.isFinite(rate) || rate < 0 || rate > 1) throw new Error(`${label} rate must be between 0 and 100%.`);
  }

  const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
  const monthlyRate = annualRate / 12;
  const rawPayment = monthlyRate === 0
    ? principal / months
    : (principal * monthlyRate * (1 + monthlyRate) ** months) / ((1 + monthlyRate) ** months - 1);
  const monthlyPayment = roundMoney(rawPayment);
  let amortizedBalance = roundMoney(principal);
  let totalInterest = 0;
  for (let installment = 0; installment < months; installment++) {
    const interest = roundMoney(amortizedBalance * monthlyRate);
    const principalDue = installment === months - 1
      ? amortizedBalance
      : Math.min(amortizedBalance, roundMoney(monthlyPayment - interest));
    totalInterest = roundMoney(totalInterest + interest);
    amortizedBalance = roundMoney(Math.max(0, amortizedBalance - principalDue));
  }
  const processingFee = roundMoney(principal * processingFeeRate);
  const insuranceFee = roundMoney(principal * insuranceFeeRate);
  // Excise duty is applied to the lender's processing fee, not the insurance premium.
  const exciseDuty = roundMoney(processingFee * exciseDutyRate);
  const totalFees = roundMoney(processingFee + insuranceFee + exciseDuty);
  const netDisbursement = roundMoney(principal - totalFees);
  const totalCost = roundMoney(totalInterest + totalFees);
  const totalPayable = roundMoney(principal + totalInterest + totalFees);

  return { principal, monthlyPayment, totalInterest, processingFee, insuranceFee, exciseDuty, totalFees, netDisbursement, totalCost, totalPayable };
}

export function buildRepaymentSchedule(principal: number, annualRate: number, months: number, firstDueDate = new Date()): Array<{ installment: number; dueDate: string; principal: number; interest: number; balance: number }> {
  const quote = calculateReducingBalanceLoan(principal, annualRate, months);
  const monthlyRate = annualRate / 12;
  let balance = principal;
  return Array.from({ length: months }, (_, index) => {
    const interest = Math.round(balance * monthlyRate * 100) / 100;
    const installmentPrincipal = index === months - 1
      ? balance
      : Math.min(balance, Math.round((quote.monthlyPayment - interest) * 100) / 100);
    balance = Math.max(0, Math.round((balance - installmentPrincipal) * 100) / 100);
    const dueDate = new Date(firstDueDate);
    dueDate.setMonth(dueDate.getMonth() + index + 1);
    return { installment: index + 1, dueDate: dueDate.toISOString().slice(0, 10), principal: installmentPrincipal, interest, balance };
  });
}
