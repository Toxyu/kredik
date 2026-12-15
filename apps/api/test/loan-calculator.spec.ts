import { buildRepaymentSchedule, calculateReducingBalanceLoan } from "@kredik/shared";
import {
  allocatePayment,
  checkOneThirdRule,
  reducingBalanceSchedule,
} from "../../../apps/web/lib/loans/calculator";

describe("reducing-balance loan calculator", () => {
  it("calculates installments, interest, processing fee and total", () => {
    const quote = calculateReducingBalanceLoan(120_000, 0.18, 12, 0.02);

    expect(quote.monthlyPayment).toBeCloseTo(11_001.6, 2);
    expect(quote.processingFee).toBe(2_400);
    expect(quote.totalInterest).toBeCloseTo(12_019.19, 1);
    expect(quote.totalPayable).toBeCloseTo(134_419.19, 1);
  });

  it("rejects amounts and tenures that cannot produce a schedule", () => {
    expect(() => calculateReducingBalanceLoan(0, 0.18, 12)).toThrow("greater than zero");
    expect(() => calculateReducingBalanceLoan(1000, 0.18, 1.5)).toThrow("whole number");
  });

  it("produces a reducing balance schedule that reaches zero", () => {
    const schedule = buildRepaymentSchedule(12_000, 0.12, 12, new Date("2026-01-01T00:00:00Z"));

    expect(schedule).toHaveLength(12);
    expect(schedule[0].balance).toBeLessThan(12_000);
    expect(schedule.at(-1)?.balance).toBe(0);
    expect(schedule[0].dueDate).toBe("2026-02-01");
  });
});

describe("KREDIK production loan invariants", () => {
  it("matches the KES 100,000 at 14.4% p.a. 12-month amortization", () => {
    const schedule = reducingBalanceSchedule(
      10_000_000,
      0.144,
      12,
      new Date("2026-01-01T00:00:00Z"),
    );
    const principal = schedule.reduce((sum, line) => sum + line.principalCents, 0);
    const interest = schedule.reduce((sum, line) => sum + line.interestCents, 0);
    const monthly = Math.round(
      (schedule[0].principalCents + schedule[0].interestCents),
    );

    expect(Math.abs(monthly - 899_754)).toBeLessThanOrEqual(100);
    expect(principal).toBe(10_000_000);
    expect(interest).toBeGreaterThan(0);
  });

  it("rejects a civil servant application that fails the 1/3 rule", () => {
    expect(checkOneThirdRule(120_000_00, 80_000_00, 50_000_00)).toBe(false);
    expect(checkOneThirdRule(120_000_00, 80_000_00, 39_999_00)).toBe(true);
  });

  it("allocates payment fees, penalty, interest, then principal", () => {
    const allocation = allocatePayment(15_000, [
      {
        installmentNumber: 1,
        dueDate: "2026-02-01",
        principalCents: 10_000,
        interestCents: 4_000,
        feesCents: 2_000,
        penaltyCents: 1_000,
        totalDueCents: 17_000,
      },
    ]);
    expect(allocation).toEqual({ fees: 2_000, penalty: 1_000, interest: 4_000, principal: 8_000 });
  });
});
