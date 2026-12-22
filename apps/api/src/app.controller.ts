import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { PrismaService } from "./prisma.service";

@Controller()
@SkipThrottle()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("health")
  health() {
    return { status: "ok", timestamp: new Date().toISOString() };
  }

  @Get("ready")
  async ready() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException("Database is not reachable.");
    }
    return { status: "ready", timestamp: new Date().toISOString() };
  }
}
