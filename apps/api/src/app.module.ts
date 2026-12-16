import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { LoansController } from "./modules/loans/loans.controller";
import { LoansService } from "./modules/loans/loans.service";
import { PrismaService } from "./prisma.service";
import { SupabaseAuthGuard } from "./common/guards/supabase-auth.guard";
import { UsersController } from "./modules/users/users.controller";
import { KycController } from "./modules/kyc/kyc.controller";
import { PaymentsController } from "./modules/payments/payments.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 900_000, limit: 100 }]),
  ],
  controllers: [LoansController, UsersController, KycController, PaymentsController],
  providers: [
    PrismaService,
    LoansService,
    SupabaseAuthGuard,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
