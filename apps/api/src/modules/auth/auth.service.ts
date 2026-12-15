import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma.service";
import { LoginDto, RegisterDto } from "./auth.dto";
import { requiredSecret } from "../../common/utils/secrets";

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async register(input: RegisterDto, ipAddress?: string) {
    const email = input.email.toLowerCase();
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { phone: input.phone }] },
      select: { id: true },
    });
    if (existing) throw new ConflictException("An account already uses that email or phone number.");
    const user = await this.prisma.user.create({
      data: {
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        email,
        phone: input.phone,
        passwordHash: await bcrypt.hash(input.password, 12),
        role: UserRole.BORROWER,
      },
    });
    await this.audit(user.id, "REGISTER", "User", user.id, ipAddress);
    return this.issueTokens(user);
  }

  async login(input: LoginDto, ipAddress?: string) {
    const user = await this.prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      await this.audit(user?.id, "LOGIN_FAILED", "User", user?.id, ipAddress);
      throw new UnauthorizedException("Email or password is incorrect.");
    }
    await this.audit(user.id, "LOGIN", "User", user.id, ipAddress);
    return this.issueTokens(user);
  }

  async refresh(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException("Account no longer exists.");
    return this.issueTokens(user);
  }

  private issueTokens(user: { id: string; email: string; role: UserRole }) {
    const payload = { sub: user.id, id: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.jwt.sign(payload, {
        secret: requiredSecret("JWT_ACCESS_SECRET"),
        expiresIn: "15m",
      }),
      refreshToken: this.jwt.sign(payload, {
        secret: requiredSecret("JWT_REFRESH_SECRET"),
        expiresIn: "7d",
      }),
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  private async audit(actorId: string | undefined, action: string, entityType: string, entityId: string | undefined, ipAddress?: string) {
    await this.prisma.auditLog.create({
      data: { actorId, action, entityType, entityId, ipAddress },
    });
  }
}
