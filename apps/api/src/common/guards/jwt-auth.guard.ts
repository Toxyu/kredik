import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Reflector } from "@nestjs/core";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { requiredSecret } from "../utils/secrets";
import { PrismaService } from "../../prisma.service";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly supabase: SupabaseClient | null;
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector, private readonly prisma: PrismaService) {
    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    this.supabase = url && anonKey ? createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }) : null;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      user?: { id: string; email: string; role: string };
    }>();
    // Browser authentication is exclusively a Supabase-issued bearer token.
    // Legacy kredik_access cookies are intentionally ignored to prevent stale-cookie
    // session restoration and cookie/Supabase race conditions.
    const match = request.headers.authorization?.match(/^Bearer\s+(.+)$/i);
    const token = match?.[1];
    if (!token) throw new UnauthorizedException("Sign in to continue.");

    let profile:
      | { id: string; email: string; role: string; accountStatus: string }
      | null = null;

    if (this.supabase) {
      const { data, error } = await this.supabase.auth.getUser(token);
      if (error || !data.user) throw new UnauthorizedException("Your session has expired. Sign in again.");
      profile = await this.prisma.user.findUnique({ where: { authId: data.user.id } });
      if (!profile && data.user.email) {
        const legacy = await this.prisma.user.findUnique({ where: { email: data.user.email.toLowerCase() } });
        if (legacy && !legacy.authId) {
          profile = await this.prisma.user.update({
            where: { id: legacy.id },
            data: { authId: data.user.id },
          });
        }
      }
    } else {
      let payload: { sub: string; id?: string; email: string };
      try {
        payload = await this.jwt.verifyAsync<{ sub: string; id?: string; email: string }>(token, { secret: requiredSecret("JWT_ACCESS_SECRET") });
      } catch {
        throw new UnauthorizedException("Your session has expired. Sign in again.");
      }
      profile = await this.prisma.user.findUnique({ where: { id: payload.sub ?? payload.id } });
    }

    if (!profile) throw new UnauthorizedException("Account no longer exists.");
    if (profile.accountStatus !== "ACTIVE") throw new UnauthorizedException("This account is unavailable.");
    request.user = { id: profile.id, email: profile.email, role: profile.role };

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles?.length && !requiredRoles.includes(profile.role)) {
      throw new ForbiddenException("You do not have permission to perform this action.");
    }
    return true;
  }
}
