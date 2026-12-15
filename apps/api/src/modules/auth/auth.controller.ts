import { Body, Controller, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import { Request, Response } from "express";
import { LoginDto, RefreshDto, RegisterDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import { JwtService } from "@nestjs/jwt";
import { Throttle } from "@nestjs/throttler";
import { requiredSecret } from "../../common/utils/secrets";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly jwt: JwtService) {}

  @Post("register")
  @Throttle({ default: { limit: 5, ttl: 900_000 } })
  async register(@Body() body: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.auth.register(body, req.ip);
    this.setCookies(res, tokens.accessToken, tokens.refreshToken);
    return { user: tokens.user };
  }

  @Post("login")
  @Throttle({ default: { limit: 5, ttl: 900_000 } })
  async login(@Body() body: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.auth.login(body, req.ip);
    this.setCookies(res, tokens.accessToken, tokens.refreshToken);
    return { user: tokens.user };
  }

  @Post("refresh")
  async refresh(@Body() body: RefreshDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.kredik_refresh ?? body.refreshToken;
    if (!token) throw new UnauthorizedException("Refresh token is required.");
    const secret = requiredSecret("JWT_REFRESH_SECRET");
    let payload: { sub: string };
    try {
      payload = await this.jwt.verifyAsync(token, {
        secret,
      });
    } catch {
      throw new UnauthorizedException("Refresh session has expired. Sign in again.");
    }
    const tokens = await this.auth.refresh(payload.sub);
    this.setCookies(res, tokens.accessToken, tokens.refreshToken);
    return { user: tokens.user };
  }

  @Post("logout")
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie("kredik_access", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" });
    res.clearCookie("kredik_refresh", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" });
    return { success: true };
  }

  private setCookies(res: Response, accessToken: string, refreshToken: string) {
    const options = { httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: "/" };
    res.cookie("kredik_access", accessToken, { ...options, maxAge: 15 * 60 * 1000 });
    res.cookie("kredik_refresh", refreshToken, { ...options, maxAge: 7 * 24 * 60 * 60 * 1000 });
  }
}
