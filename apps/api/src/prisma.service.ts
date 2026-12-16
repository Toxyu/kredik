import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    // Keep auth and public routes available when the database is temporarily
    // unreachable. Data queries will surface their own Prisma connection error.
    return;
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
