import { BadRequestException, Body, Controller, Ip, Param, Post, UseGuards } from "@nestjs/common";
import { createCipheriv, randomBytes } from "crypto";
import { IsIn } from "class-validator";
import { Throttle } from "@nestjs/throttler";
import { CurrentUser, AuthenticatedUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PrismaService } from "../../prisma.service";
import { SubmitKycDto } from "./kyc.dto";

class ReviewKycDto {
  @IsIn(["VERIFIED", "REJECTED"])
  status!: "VERIFIED" | "REJECTED";
}

@Controller("kyc")
export class KycController {
  constructor(private readonly prisma: PrismaService) {}

  @Post("submit")
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 3, ttl: 900_000 } })
  async submit(@CurrentUser() user: AuthenticatedUser, @Body() dto: SubmitKycDto, @Ip() ip: string) {
    if (!dto.dataConsent) throw new BadRequestException("Consent to KREDIK's privacy notice is required.");
    const keyHex = process.env.PII_ENCRYPTION_KEY;
    if (!keyHex || !/^[0-9a-fA-F]{64}$/.test(keyHex)) {
      throw new BadRequestException("PII encryption is not configured. Set a 32-byte hexadecimal PII_ENCRYPTION_KEY.");
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const profile = await tx.user.update({
        where: { id: user.id },
        data: {
          phone: dto.phone,
          kycStatus: "PENDING",
          nationalIdEnc: this.encrypt(dto.nationalId, Buffer.from(keyHex, "hex")),
          kraPinEnc: this.encrypt(dto.kraPin, Buffer.from(keyHex, "hex")),
          consentAt: new Date(),
          monthlyIncome: dto.monthlyIncome,
        },
        select: { id: true, kycStatus: true, consentAt: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "KYC_SUBMITTED",
          entityType: "User",
          entityId: user.id,
          ipAddress: ip,
          metadata: { selfieReference: dto.selfieReference, nationalIdPhotoReference: dto.nationalIdPhotoReference },
        },
      });
      return profile;
    });
    return updated;
  }

  @Post(":id/review")
  @UseGuards(JwtAuthGuard)
  @Roles("LOAN_OFFICER", "ADMIN", "SUPER_ADMIN")
  async review(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("id") id: string,
    @Body() dto: ReviewKycDto,
    @Ip() ip: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const pending = await tx.user.findFirst({
        where: { id, kycStatus: "PENDING", nationalIdEnc: { not: null } },
        select: { id: true },
      });
      if (!pending) throw new BadRequestException("Only a pending KYC review can be updated.");
      const updated = await tx.user.update({
        where: { id },
        data: { kycStatus: dto.status },
        select: { id: true, kycStatus: true },
      });
      await tx.auditLog.create({
        data: { actorId: actor.id, action: `KYC_${dto.status}`, entityType: "User", entityId: id, ipAddress: ip },
      });
      return updated;
    });
  }

  private encrypt(value: string, key: Buffer): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    return `${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${encrypted.toString("hex")}`;
  }
}
