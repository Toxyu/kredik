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

    return this.prisma.$transaction(async (tx) => {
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
        },
      });
      await tx.auditLog.create({
        data: { actorId: userId, action: "LOAN_APPLIED", entityType: "Loan", entityId: loan.id, ipAddress, metadata: { status: LoanStatus.PENDING, score } },
      });
      return loan;
    });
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
    return this.prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findUnique({ where: { id: loanId }, include: { product: true } });
      if (!loan) throw new NotFoundException("Loan application not found.");
      if (loan.status !== LoanStatus.PENDING && loan.status !== LoanStatus.UNDER_REVIEW) {
        throw new BadRequestException("Only pending applications can be reviewed.");
      }
      const transition = await tx.loan.updateMany({
        where: { id: loanId, status: { in: [LoanStatus.PENDING, LoanStatus.UNDER_REVIEW] } },
        data: {
          status: status === "APPROVED" ? LoanStatus.APPROVED : LoanStatus.REJECTED,
          reviewedById: reviewerId,
          reviewedAt: new Date(),
          officerNote,
        },
      });
      if (transition.count !== 1) throw new BadRequestException("This application was already reviewed.");
      const updated = await tx.loan.findUniqueOrThrow({ where: { id: loanId } });
      if (status === "APPROVED") {
        await this.createSchedule(tx, loan.id, Number(loan.principal), Number(loan.annualRate), loan.tenureMonths);
      }
      await tx.auditLog.create({
        data: { actorId: reviewerId, action: `LOAN_${status}`, entityType: "Loan", entityId: loanId, ipAddress, metadata: { officerNote } },
      });
      return updated;
    });
  }

  async disburse(loanId: string, actorId: string, idempotencyKey: string, ipAddress?: string) {
    void loanId;
    void actorId;
    void idempotencyKey;
    void ipAddress;
    throw new ServiceUnavailableException("Real disbursement is NOT READY. No funds will be moved.");
  }

  async repay(loanId: string, userId: string, dto: PaymentDto, ipAddress?: string) {
    void loanId;
    void userId;
    void dto;
    void ipAddress;
    throw new ServiceUnavailableException("Real repayment processing is NOT READY. No payment will be accepted.");
  }

  private score(user: { creditScore: number; employmentYears: number; monthlyIncome: Prisma.Decimal | null }): number {
    const incomeBoost = Math.min(50, Number(user.monthlyIncome ?? 0) / 2_000);
    return Math.max(0, Math.min(1000, Math.round(user.creditScore + Math.min(user.employmentYears, 10) * 5 + incomeBoost)));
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
