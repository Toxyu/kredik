import { CanActivate, ExecutionContext, ForbiddenException, Injectable, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { PrismaService } from "../../prisma.service";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly supabase: SupabaseClient | null;
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {
    const url = process.env.SUPABASE_URL;
    const publishableKey = process.env.SUPABASE_ANON_KEY;
    this.supabase = url && publishableKey ? createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }) : null;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.supabase) throw new ServiceUnavailableException("Authentication service is not configured.");
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: string }; user?: { id: string; email: string; role: string } }>();
    // Verify Supabase bearer token only. Ignore legacy cookies and client-supplied roles.
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new UnauthorizedException("Sign in to continue.");
    const { data, error } = await this.supabase.auth.getUser(token);
    if (error || !data.user) throw new UnauthorizedException("Your session has expired. Sign in again.");

    let profile = await this.prisma.user.findUnique({ where: { authId: data.user.id } });
    if (!profile && data.user.email) {
      const legacy = await this.prisma.user.findUnique({ where: { email: data.user.email.toLowerCase() } });
      if (legacy && !legacy.authId) profile = await this.prisma.user.update({ where: { id: legacy.id }, data: { authId: data.user.id } });
    }
    if (!profile) throw new UnauthorizedException("Account profile is not linked to this sign-in.");
    if (profile.accountStatus !== "ACTIVE") throw new UnauthorizedException("This account is unavailable.");
    request.user = { id: profile.id, email: profile.email, role: profile.role };

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (requiredRoles?.length && !requiredRoles.includes(profile.role)) throw new ForbiddenException("You do not have permission to perform this action.");
    return true;
  }
}
