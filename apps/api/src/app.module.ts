import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { AuthController } from "./modules/auth/auth.controller";
import { AuthService } from "./modules/auth/auth.service";
import { LoansController } from "./modules/loans/loans.controller";
import { LoansService } from "./modules/loans/loans.service";
import { PrismaService } from "./prisma.service";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { UsersController } from "./modules/users/users.controller";
import { KycController } from "./modules/kyc/kyc.controller";
import { PaymentsController } from "./modules/payments/payments.controller";
import { AppController } from "./app.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({}),
    ThrottlerModule.forRoot([{ ttl: 900_000, limit: 100 }]),
  ],
  controllers: [AppController, AuthController, LoansController, UsersController, KycController, PaymentsController],
  providers: [
    PrismaService,
    AuthService,
    LoansService,
    JwtAuthGuard,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
