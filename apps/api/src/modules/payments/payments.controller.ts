import { Controller, Get, UseGuards } from "@nestjs/common";
import { CurrentUser, AuthenticatedUser } from "../../common/decorators/current-user.decorator";
import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { PrismaService } from "../../prisma.service";

@Controller("payments")
export class PaymentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("mine")
  @UseGuards(SupabaseAuthGuard)
  mine(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.transaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, type: true, status: true, amount: true, provider: true, transactionId: true, createdAt: true },
    });
  }
}
