import { ServiceUnavailableException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { LoanStatus } from "@prisma/client";
import { PrismaService } from "../src/prisma.service";
import { LoansService } from "../src/modules/loans/loans.service";
import { ApplyLoanDto, PaymentDto } from "../src/modules/loans/dto/loan.dto";

describe("LoansService simulated financial operations", () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalSimulationFlag = process.env.ENABLE_SIMULATED_FINANCIALS;
  let moduleRef: TestingModule;
  let service: LoansService;

  beforeEach(async () => {
    process.env.NODE_ENV = "test";
    delete process.env.ENABLE_SIMULATED_FINANCIALS;
    moduleRef = await Test.createTestingModule({
      providers: [
        LoansService,
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();
    service = moduleRef.get(LoansService);
  });

  afterEach(async () => {
    await moduleRef.close();
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    if (originalSimulationFlag === undefined) delete process.env.ENABLE_SIMULATED_FINANCIALS;
    else process.env.ENABLE_SIMULATED_FINANCIALS = originalSimulationFlag;
  });

  it("does not record a simulated repayment unless explicitly enabled", async () => {
    const payment: PaymentDto = { amount: 100, idempotencyKey: "test-idempotency-key" };

    await expect(service.repay("loan-id", "user-id", payment)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it("does not permit simulated financial operations in production", async () => {
    process.env.ENABLE_SIMULATED_FINANCIALS = "true";
    process.env.NODE_ENV = "production";

    await expect(service.disburse("loan-id", "admin-id", "test-idempotency-key")).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it("keeps every new loan application pending until an officer reviews it", async () => {
    const transaction = {
      loan: { create: jest.fn().mockResolvedValue({ id: "loan-id" }) },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
      repayment: { createMany: jest.fn() },
    };
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          kycStatus: "VERIFIED",
          creditScore: 999,
          employmentYears: 20,
          monthlyIncome: 100_000,
        }),
      },
      loanProduct: {
        findUnique: jest.fn().mockResolvedValue({
          id: "product-id",
          active: true,
          minAmount: 100,
          maxAmount: 20_000,
          minMonths: 1,
          maxMonths: 12,
          annualRate: 0.1,
          processingFeeRate: 0.02,
        }),
      },
      loan: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) => callback(transaction)),
    } as unknown as PrismaService;
    const service = new LoansService(prisma);
    const application: ApplyLoanDto = {
      productCode: "PERSONAL",
      amount: 10_000,
      tenureMonths: 6,
      purpose: "Emergency expenses",
      termsAccepted: true,
      idempotencyKey: "application-idempotency-key",
    };

    await service.apply("user-id", application);

    expect(transaction.loan.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: LoanStatus.PENDING }),
    }));
    expect(transaction.repayment.createMany).not.toHaveBeenCalled();
  });
});
