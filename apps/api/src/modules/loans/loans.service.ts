import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import { LoanStatus, Prisma } from "@prisma/client";
import { buildRepaymentSchedule, calculateReducingBalanceLoan } from "@kredik/shared";
import { PrismaService } from "../../prisma.service";
import { ApplyLoanDto, PaymentDto } from "./dto/loan.dto";

@Injectable()
export class LoansService {
  constructor(private readonly prisma: PrismaService) {}

  listProducts() {
    return this.prisma.loanProduct.findMany({ where: { active: true }, orderBy: { minAmount: "asc" } });
  }

  async apply(userId: string, dto: ApplyLoanDto, ipAddress?: string) {
    if (!dto.termsAccepted) throw new BadRequestException("Accept the loan terms before submitting.");
    const [user, product] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.loanProduct.findUnique({ where: { code: dto.productCode } }),
    ]);
    if (!user) throw new NotFoundException("Borrower account not found.");
    const existing = await this.prisma.loan.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
      include: { product: true },
    });
    if (existing) return this.idempotentApplication(existing, userId, dto);
    if (!product?.active) throw new NotFoundException("That loan product is not available.");
    if (user.kycStatus !== "VERIFIED") throw new BadRequestException("Complete and verify your KYC before applying.");
    if (dto.amount < Number(product.minAmount) || dto.amount > Number(product.maxAmount)) {
      throw new BadRequestException(`Amount must be between KES ${product.minAmount} and KES ${product.maxAmount}.`);
    }
    if (dto.tenureMonths < product.minMonths || dto.tenureMonths > product.maxMonths) {
      throw new BadRequestException(`Tenure must be between ${product.minMonths} and ${product.maxMonths} months.`);
    }
    if (dto.productCode === "CIVIL_SERVANT") {
      if (!dto.employer || !dto.payrollNumber || dto.netSalary === undefined || dto.basicSalary === undefined) {
        throw new BadRequestException("Employer, payroll number, net salary and basic salary are required for checkoff.");
      }
      if (dto.netSalary - calculateReducingBalanceLoan(dto.amount, Number(product.annualRate), dto.tenureMonths).monthlyPayment < dto.basicSalary / 3) {
        throw new BadRequestException("This repayment would leave less than one-third of your basic salary.");
      }
    }
    const quote = calculateReducingBalanceLoan(dto.amount, Number(product.annualRate), dto.tenureMonths, Number(product.processingFeeRate));
    const score = this.score(user);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const loan = await tx.loan.create({
          data: {
            userId,
            productId: product.id,
            status: LoanStatus.PENDING,
            principal: dto.amount,
            annualRate: product.annualRate,
            processingFee: quote.processingFee,
            tenureMonths: dto.tenureMonths,
            monthlyPayment: quote.monthlyPayment,
            purpose: dto.purpose,
            termsAcceptedAt: new Date(),
            employer: dto.employer,
            payrollNumber: dto.payrollNumber,
            netSalary: dto.netSalary,
            basicSalary: dto.basicSalary,
            creditScore: score,
            idempotencyKey: dto.idempotencyKey,
          },
        });
        await tx.auditLog.create({
          data: { actorId: userId, action: "LOAN_APPLIED", entityType: "Loan", entityId: loan.id, ipAddress, metadata: { status: LoanStatus.PENDING, score } },
        });
        return loan;
      });
    } catch (reason) {
      if (reason instanceof Prisma.PrismaClientKnownRequestError && reason.code === "P2002") {
        const duplicate = await this.prisma.loan.findUnique({
          where: { idempotencyKey: dto.idempotencyKey },
          include: { product: true },
        });
        if (duplicate) return this.idempotentApplication(duplicate, userId, dto);
      }
      throw reason;
    }
  }

  async myLoans(userId: string) {
    return this.prisma.loan.findMany({
      where: { userId },
      include: { product: true, schedule: { orderBy: { installment: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async adminLoans() {
    return this.prisma.loan.findMany({
      where: { status: { in: [LoanStatus.PENDING, LoanStatus.UNDER_REVIEW, LoanStatus.APPROVED] } },
      include: { product: true, user: { select: { firstName: true, lastName: true, email: true, phone: true, creditScore: true, kycStatus: true } } },
      orderBy: { createdAt: "asc" },
    });
  }

  async review(loanId: string, reviewerId: string, status: "APPROVED" | "REJECTED", officerNote?: string, ipAddress?: string) {
    const loan = await this.prisma.loan.findUnique({ where: { id: loanId }, include: { product: true } });
    if (!loan) throw new NotFoundException("Loan application not found.");
    if (loan.status !== LoanStatus.PENDING && loan.status !== LoanStatus.UNDER_REVIEW) {
      throw new BadRequestException("Only pending applications can be reviewed.");
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.loan.update({
        where: { id: loanId },
        data: {
          status: status === "APPROVED" ? LoanStatus.APPROVED : LoanStatus.REJECTED,
          reviewedById: reviewerId,
          reviewedAt: new Date(),
          officerNote,
        },
      });
      if (status === "APPROVED") {
        await this.createSchedule(tx, loan.id, Number(loan.principal), Number(loan.annualRate), loan.tenureMonths);
      }
      await tx.auditLog.create({ data: { actorId: reviewerId, action: `LOAN_${status}`, entityType: "Loan", entityId: loanId, ipAddress, metadata: { officerNote } } });
      return updated;
    });
  }

  async disburse(loanId: string, actorId: string, idempotencyKey: string, ipAddress?: string) {
    this.assertSimulatedFinancialsEnabled("Disbursement");
    return this.prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findUnique({ where: { id: loanId } });
      if (!loan) throw new NotFoundException("Loan application not found.");
      const existing = await tx.transaction.findUnique({ where: { idempotencyKey } });
      if (existing) {
        if (existing.loanId !== loanId || existing.type !== "DISBURSEMENT") {
          throw new BadRequestException("That idempotency key was already used for a different transaction.");
        }
        return existing;
      }
      if (loan.status !== LoanStatus.APPROVED) throw new BadRequestException("Only approved loans can be disbursed.");
      const transactionId = `MOCK-${Date.now()}-${loan.id.slice(-6)}`;
      const transaction = await tx.transaction.create({
        data: {
          userId: loan.userId,
          loanId,
          type: "DISBURSEMENT",
          status: "COMPLETED",
          amount: loan.principal,
          transactionId,
          idempotencyKey,
          metadata: { channel: "SIMULATED_MPESA", message: "Demo disbursement; no funds moved." },
        },
      });
      await tx.loan.update({ where: { id: loanId }, data: { status: LoanStatus.ACTIVE } });
      await tx.auditLog.create({ data: { actorId, action: "LOAN_DISBURSED_MOCK", entityType: "Loan", entityId: loanId, ipAddress, metadata: { transactionId } } });
      return transaction;
    });
  }

  async repay(loanId: string, userId: string, dto: PaymentDto, ipAddress?: string) {
    this.assertSimulatedFinancialsEnabled("Payment processing");
    return this.prisma.$transaction(async (tx) => {
      const duplicate = await tx.transaction.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
      if (duplicate) {
        if (duplicate.userId !== userId || duplicate.loanId !== loanId || duplicate.type !== "REPAYMENT") {
          throw new BadRequestException("That idempotency key was already used for a different transaction.");
        }
        return duplicate;
      }
      const loan = await tx.loan.findFirst({ where: { id: loanId, userId }, include: { schedule: { orderBy: { installment: "asc" } } } });
      if (!loan) throw new NotFoundException("Loan not found.");
      if (loan.status !== LoanStatus.ACTIVE && loan.status !== LoanStatus.DISBURSED) throw new BadRequestException("This loan is not open for repayment.");
      const totalOwed = loan.schedule.reduce(
        (sum, line) => sum + Number(line.principalDue) + Number(line.interestDue) - Number(line.principalPaid) - Number(line.interestPaid),
        0,
      );
      if (dto.amount > totalOwed + 0.01) throw new BadRequestException("Payment is greater than the outstanding scheduled balance.");
      const transaction = await tx.transaction.create({
        data: {
          userId,
          loanId,
          type: "REPAYMENT",
          status: "COMPLETED",
          amount: dto.amount,
          transactionId: dto.mpesaCode?.toUpperCase() ?? `MOCKPAY-${Date.now()}`,
          idempotencyKey: dto.idempotencyKey,
          metadata: { channel: dto.mpesaCode ? "MPESA_CODE_DEMO" : "SIMULATED_STK", allocation: "interest > principal (processing fee charged upfront)" },
        },
      });
      let remaining = dto.amount;
      for (const line of loan.schedule) {
        if (remaining <= 0) break;
        const interestOwed = Number(line.interestDue) - Number(line.interestPaid);
        const principalOwed = Number(line.principalDue) - Number(line.principalPaid);
        const interestPaid = Math.min(remaining, interestOwed);
        remaining -= interestPaid;
        const principalPaid = Math.min(remaining, principalOwed);
        remaining -= principalPaid;
        if (interestPaid || principalPaid) {
          await tx.repayment.update({
            where: { id: line.id },
            data: {
              interestPaid: { increment: interestPaid },
              principalPaid: { increment: principalPaid },
            },
          });
        }
      }
      const newBalance = totalOwed - dto.amount;
      if (newBalance <= 0.01) await tx.loan.update({ where: { id: loanId }, data: { status: LoanStatus.COMPLETED } });
      await tx.auditLog.create({ data: { actorId: userId, action: "REPAYMENT_RECEIVED", entityType: "Transaction", entityId: transaction.id, ipAddress, metadata: { amount: dto.amount } } });
      return transaction;
    });
  }

  private score(user: { creditScore: number; employmentYears: number; monthlyIncome: Prisma.Decimal | null }): number {
    const incomeBoost = Math.min(50, Number(user.monthlyIncome ?? 0) / 2_000);
    return Math.max(0, Math.min(1000, Math.round(user.creditScore + Math.min(user.employmentYears, 10) * 5 + incomeBoost)));
  }

  private assertSimulatedFinancialsEnabled(operation: string) {
    if (process.env.NODE_ENV === "production" || process.env.ENABLE_SIMULATED_FINANCIALS !== "true") {
      throw new ServiceUnavailableException(
        `${operation} is unavailable because a verified financial provider is not configured. No financial record was changed.`,
      );
    }
  }

  private idempotentApplication(
    existing: Prisma.LoanGetPayload<{ include: { product: true } }>,
    userId: string,
    dto: ApplyLoanDto,
  ) {
    const matchesOptionalAmount = (stored: Prisma.Decimal | null, requested: number | undefined) =>
      stored === null ? requested === undefined : requested !== undefined && Number(stored) === requested;
    const matches =
      existing.userId === userId &&
      existing.product.code === dto.productCode &&
      Number(existing.principal) === dto.amount &&
      existing.tenureMonths === dto.tenureMonths &&
      existing.purpose === dto.purpose &&
      existing.employer === (dto.employer ?? null) &&
      existing.payrollNumber === (dto.payrollNumber ?? null) &&
      matchesOptionalAmount(existing.netSalary, dto.netSalary) &&
      matchesOptionalAmount(existing.basicSalary, dto.basicSalary);
    if (!matches) {
      throw new BadRequestException("That idempotency key was already used for a different loan application.");
    }
    return existing;
  }

  private async createSchedule(tx: Prisma.TransactionClient, loanId: string, principal: number, rate: number, months: number) {
    const schedule = buildRepaymentSchedule(principal, rate, months);
    await tx.repayment.createMany({
      data: schedule.map((line) => ({
        loanId,
        installment: line.installment,
        dueDate: new Date(`${line.dueDate}T00:00:00.000Z`),
        principalDue: line.principal,
        interestDue: line.interest,
      })),
      skipDuplicates: true,
    });
  }
}
