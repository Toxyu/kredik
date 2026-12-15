import { buildRepaymentSchedule, calculateReducingBalanceLoan } from "@kredik/shared";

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
