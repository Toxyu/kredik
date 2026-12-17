import { Controller, Get, UseGuards } from "@nestjs/common";
import { CurrentUser, AuthenticatedUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { PrismaService } from "../../prisma.service";

@Controller("users")
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("me")
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true, email: true, phone: true, firstName: true, lastName: true,
        role: true, accountStatus: true, kycStatus: true, creditScore: true,
        monthlyIncome: true, createdAt: true,
      },
    });
  }

  @Get("admin/kyc")
  @UseGuards(JwtAuthGuard)
  @Roles("LOAN_OFFICER", "ADMIN", "SUPER_ADMIN")
  kycQueue() {
    return this.prisma.user.findMany({
      where: { kycStatus: "PENDING", nationalIdEnc: { not: null } },
      orderBy: { createdAt: "asc" },
      select: { id: true, firstName: true, lastName: true, email: true, kycStatus: true },
    });
  }
}
