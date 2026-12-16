import { Controller, Get, UseGuards } from "@nestjs/common";
import { CurrentUser, AuthenticatedUser } from "../../common/decorators/current-user.decorator";
import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { PrismaService } from "../../prisma.service";

@Controller("users")
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("me")
  @UseGuards(SupabaseAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true, email: true, phone: true, firstName: true, lastName: true,
        role: true, kycStatus: true, creditScore: true, monthlyIncome: true,
      },
    });
  }

  @Get("admin/kyc")
  @UseGuards(SupabaseAuthGuard)
  @Roles("LOAN_OFFICER", "ADMIN", "SUPER_ADMIN")
  kycQueue() {
    return this.prisma.user.findMany({
      where: { kycStatus: "PENDING", nationalIdEnc: { not: null } },
      orderBy: { createdAt: "asc" },
      select: { id: true, firstName: true, lastName: true, email: true, kycStatus: true },
    });
  }
}
