import { BadRequestException, ConflictException, Injectable, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { UserRole } from "@prisma/client";
import { PrismaService } from "../../prisma.service";
import { LoginDto, RegisterDto } from "./auth.dto";

@Injectable()
export class AuthService {
  private readonly supabase: SupabaseClient | null;
  constructor(private readonly prisma: PrismaService) {
    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    this.supabase = url && anonKey ? createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }) : null;
  }

  async register(input: RegisterDto, ipAddress?: string) {
    this.requireSupabase();
    if (input.password !== input.confirmPassword) throw new BadRequestException("Passwords do not match.");
    if (!input.consent) throw new BadRequestException("You must accept the privacy policy and terms.");
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findFirst({ where: { OR: [{ email }, { phone: input.phone }] } });
    if (existing) throw new ConflictException("An account with these details already exists.");
    const { data, error } = await this.supabase!.auth.signUp({
      email,
      password: input.password,
      options: {
        emailRedirectTo: process.env.WEB_ORIGIN ? `${process.env.WEB_ORIGIN}/auth/callback` : undefined,
        data: { first_name: input.firstName.trim(), last_name: input.lastName.trim(), phone: input.phone },
      },
    });
    if (error) {
      if (/already|exists|registered/i.test(error.message)) throw new ConflictException("An account with these details already exists.");
      throw new BadRequestException("We could not create the account. Please check the details and try again.");
    }
    if (!data.user) throw new BadRequestException("Account creation could not be completed.");
    const user = await this.prisma.user.upsert({
      where: { email },
      update: { authId: data.user.id, firstName: input.firstName.trim(), lastName: input.lastName.trim(), phone: input.phone, consentAt: new Date() },
      create: { authId: data.user.id, firstName: input.firstName.trim(), lastName: input.lastName.trim(), email, phone: input.phone, role: UserRole.BORROWER, consentAt: new Date() },
    });
    await this.audit(user.id, "REGISTER", "User", user.id, ipAddress);
    return {
      user: { id: user.id, email: user.email, role: user.role },
      confirmationRequired: !data.session,
      accessToken: data.session?.access_token,
      refreshToken: data.session?.refresh_token,
    };
  }

  async login(input: LoginDto, ipAddress?: string) {
    this.requireSupabase();
    const email = input.email.trim().toLowerCase();
    const { data, error } = await this.supabase!.auth.signInWithPassword({ email, password: input.password });
    if (error || !data.session || !data.user) {
      const profile = await this.prisma.user.findUnique({ where: { email } });
      await this.audit(profile?.id, "LOGIN_FAILED", "User", profile?.id, ipAddress);
      throw new UnauthorizedException("Email or password is incorrect.");
    }
    const user = await this.resolveProfile(data.user.id, email);
    if (!user || (user as { accountStatus?: string }).accountStatus !== "ACTIVE") throw new UnauthorizedException("This account is unavailable.");
    await this.audit(user.id, "LOGIN", "User", user.id, ipAddress);
    return {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async refresh(refreshToken: string) {
    this.requireSupabase();
    const { data, error } = await this.supabase!.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session || !data.user) throw new UnauthorizedException("Refresh session has expired. Sign in again.");
    const user = await this.resolveProfile(data.user.id, data.user.email ?? "");
    if (!user) throw new UnauthorizedException("Account no longer exists.");
    return { accessToken: data.session.access_token, refreshToken: data.session.refresh_token, user: { id: user.id, email: user.email, role: user.role } };
  }

  async forgotPassword(email: string) {
    this.requireSupabase();
    await this.supabase!.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: process.env.WEB_ORIGIN ? `${process.env.WEB_ORIGIN}/reset-password` : undefined,
    });
    return { success: true };
  }

  async logout(accessToken: string) {
    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    if (url && anonKey && accessToken) {
      await fetch(`${url}/auth/v1/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, apikey: anonKey },
      }).catch(() => undefined);
    }
    return { success: true };
  }

  async resolveProfile(authId: string, email: string) {
    const mapped = await this.prisma.user.findUnique({ where: { authId } });
    if (mapped) return mapped;
    if (!email) return null;
    const legacy = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!legacy || legacy.authId) return legacy?.authId ? legacy : null;
    return this.prisma.user.update({ where: { id: legacy.id }, data: { authId } });
  }

  private async audit(actorId: string | undefined, action: string, entityType: string, entityId: string | undefined, ipAddress?: string) {
    await this.prisma.auditLog.create({
      data: { actorId, action, entityType, entityId, ipAddress },
    });
  }

  private requireSupabase() {
    if (!this.supabase) throw new ServiceUnavailableException("Authentication service is not configured.");
  }
}
