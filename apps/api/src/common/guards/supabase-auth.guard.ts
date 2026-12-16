import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import { PrismaService } from "../../prisma.service";
import { ROLES_KEY } from "../decorators/roles.decorator";

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      user?: { id: string; email: string; role: string };
    }>();
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new UnauthorizedException("Sign in to continue.");

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY;
    if (!url || !key) {
      throw new InternalServerErrorException("Supabase authentication is not configured.");
    }

    const supabase = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    const authUser = authData.user;
    if (authError || !authUser?.email || !authUser.email_confirmed_at) {
      throw new UnauthorizedException("Your session is invalid or your email is not confirmed.");
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("full_name, phone, role")
      .eq("id", authUser.id)
      .single();
    if (profileError || !profile || !profile.phone) {
      throw new UnauthorizedException("Your account profile is incomplete. Contact support.");
    }

    const role = profile.role === "admin"
      ? UserRole.ADMIN
      : profile.role === "loan_officer"
        ? UserRole.LOAN_OFFICER
        : UserRole.BORROWER;
    const [firstName, ...lastName] = profile.full_name.trim().split(/\s+/);
    if (!firstName) throw new UnauthorizedException("Your account profile is incomplete. Contact support.");
    const email = authUser.email.toLowerCase();
    const duplicate = await this.prisma.user.findFirst({
      where: {
        OR: [{ email }, { phone: profile.phone }],
        NOT: { id: authUser.id },
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ForbiddenException("Your account details conflict with an existing record. Contact support.");
    }

    const user = await this.prisma.user.upsert({
      where: { id: authUser.id },
      create: {
        id: authUser.id,
        email,
        phone: profile.phone,
        firstName,
        lastName: lastName.join(" ") || firstName,
        role,
      },
      update: {
        email,
        phone: profile.phone,
        firstName,
        lastName: lastName.join(" ") || firstName,
        role,
      },
      select: { id: true, email: true, role: true },
    });

    request.user = { id: user.id, email: user.email, role: user.role };
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles?.length && !requiredRoles.includes(user.role)) return false;
    return true;
  }
}
