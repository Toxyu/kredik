export type Schedule = {
  installmentNumber: number;
  dueDate: string;
  principalCents: number;
  interestCents: number;
  feesCents: number;
  penaltyCents: number;
  totalDueCents: number;
};

export function reducingBalanceSchedule(
  principalCents: number,
  annualRate: number,
  tenureMonths: number,
  firstDueDate = new Date(),
): Schedule[] {
  if (!Number.isSafeInteger(principalCents) || principalCents <= 0) {
    throw new Error("Principal must be a positive integer amount of cents.");
  }
  if (!Number.isInteger(tenureMonths) || tenureMonths < 1 || tenureMonths > 72) {
    throw new Error("Tenure must be between 1 and 72 months.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 1) {
    throw new Error("Annual interest rate must be between 0 and 100 percent.");
  }

  const monthlyRate = annualRate / 12;
  let remainingCents = principalCents;
  const amortizationBase = (1 + monthlyRate) ** tenureMonths;
  const monthlyPaymentCents = monthlyRate === 0
    ? Math.round(principalCents / tenureMonths)
    : Math.round((principalCents * monthlyRate * amortizationBase) / (amortizationBase - 1));

  return Array.from({ length: tenureMonths }, (_, index) => {
    const interestCents = Math.round(remainingCents * monthlyRate);
    let principalDueCents = index === tenureMonths - 1
      ? remainingCents
      : Math.max(0, monthlyPaymentCents - interestCents);
    if (principalDueCents > remainingCents) principalDueCents = remainingCents;
    const dueDate = new Date(firstDueDate);
    dueDate.setUTCMonth(dueDate.getUTCMonth() + index + 1);
    dueDate.setUTCHours(0, 0, 0, 0);
    remainingCents -= principalDueCents;

    return {
      installmentNumber: index + 1,
      dueDate: dueDate.toISOString().slice(0, 10),
      principalCents: principalDueCents,
      interestCents,
      feesCents: 0,
      penaltyCents: 0,
      totalDueCents: principalDueCents + interestCents,
    };
  });
}

export function checkOneThirdRule(
  basicPayCents: number,
  netPayCents: number,
  newDeductionCents: number,
): boolean {
  if (![basicPayCents, netPayCents, newDeductionCents].every(Number.isSafeInteger)) return false;
  if (basicPayCents < 0 || netPayCents < 0 || newDeductionCents < 0) return false;
  return netPayCents - newDeductionCents >= basicPayCents / 3;
}

export type PaymentAllocation = {
  fees: number;
  penalty: number;
  interest: number;
  principal: number;
};

export function allocatePayment(
  paymentCents: number,
  schedule: Schedule[],
): PaymentAllocation {
  if (!Number.isSafeInteger(paymentCents) || paymentCents < 0) {
    throw new Error("Payment must be a non-negative integer amount of cents.");
  }
  let remaining = paymentCents;
  let fees = 0;
  let penalty = 0;
  let interest = 0;
  let principal = 0;

  for (const line of schedule) {
    if (remaining === 0) break;
    const feeApplied = Math.min(remaining, line.feesCents);
    fees += feeApplied;
    remaining -= feeApplied;

    const penaltyApplied = Math.min(remaining, line.penaltyCents);
    penalty += penaltyApplied;
    remaining -= penaltyApplied;

    const interestApplied = Math.min(remaining, line.interestCents);
    interest += interestApplied;
    remaining -= interestApplied;

    const principalApplied = Math.min(remaining, line.principalCents);
    principal += principalApplied;
    remaining -= principalApplied;
  }
  return { fees, penalty, interest, principal };
}
