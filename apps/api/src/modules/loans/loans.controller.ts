import { Body, Controller, Get, Ip, Param, Post, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { CurrentUser, AuthenticatedUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ApplyLoanDto, DisburseDto, PaymentDto, ReviewLoanDto } from "./dto/loan.dto";
import { LoansService } from "./loans.service";

@Controller("loans")
export class LoansController {
  constructor(private readonly loans: LoansService) {}

  @Get("products")
  products() {
    return this.loans.listProducts();
  }

  @Get("mine")
  @UseGuards(JwtAuthGuard)
  mine(@CurrentUser() user: AuthenticatedUser) {
    return this.loans.myLoans(user.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  apply(@CurrentUser() user: AuthenticatedUser, @Body() dto: ApplyLoanDto, @Ip() ip: string) {
    return this.loans.apply(user.id, dto, ip);
  }

  @Get("admin/queue")
  @UseGuards(JwtAuthGuard)
  @Roles("LOAN_OFFICER", "ADMIN", "SUPER_ADMIN")
  queue() {
    return this.loans.adminLoans();
  }

  @Post(":id/review")
  @UseGuards(JwtAuthGuard)
  @Roles("LOAN_OFFICER", "ADMIN", "SUPER_ADMIN")
  review(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: ReviewLoanDto, @Ip() ip: string) {
    return this.loans.review(id, user.id, dto.status, dto.officerNote, ip);
  }

  @Post(":id/disburse")
  @UseGuards(JwtAuthGuard)
  @Roles("ADMIN", "SUPER_ADMIN")
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  disburse(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: DisburseDto, @Ip() ip: string) {
    return this.loans.disburse(id, user.id, dto.idempotencyKey, ip);
  }

  @Post(":id/repay")
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  repay(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: PaymentDto, @Ip() ip: string) {
    return this.loans.repay(id, user.id, dto, ip);
  }
}
