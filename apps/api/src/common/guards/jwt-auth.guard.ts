import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { requiredSecret } from "../utils/secrets";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string; "x-requested-with"?: string };
      cookies?: Record<string, string>;
      user?: { id: string; email: string; role: string };
      method: string;
    }>();
    const token =
      request.cookies?.kredik_access ??
      request.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) throw new UnauthorizedException("Sign in to continue.");
    if (
      request.cookies?.kredik_access &&
      !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
      request.headers["x-requested-with"] !== "KREDIK"
    ) {
      throw new UnauthorizedException("A valid request origin token is required.");
    }

    const secret = requiredSecret("JWT_ACCESS_SECRET");
    let authenticatedUser: { id: string; email: string; role: string };
    try {
      authenticatedUser = await this.jwt.verifyAsync<{ id: string; email: string; role: string }>(token, {
        secret,
      });
    } catch {
      throw new UnauthorizedException("Your session has expired. Sign in again.");
    }
    request.user = authenticatedUser;

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles?.length && !requiredRoles.includes(authenticatedUser.role)) return false;
    return true;
  }
}
