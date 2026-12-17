import { Body, Controller, Post, Req, Res, UnauthorizedException, BadRequestException } from "@nestjs/common";
import { Request, Response } from "express";
import { ForgotPasswordDto, LoginDto, RefreshDto, RegisterDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import { Throttle } from "@nestjs/throttler";
import { Matches, MinLength, IsString } from "class-validator";

class ResetPasswordDto {
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/)
  @MinLength(10)
  password!: string;

  @IsString()
  confirmPassword!: string;
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @Throttle({ default: { limit: 5, ttl: 900_000 } })
  async register(@Body() body: RegisterDto, @Req() req: Request) {
    const result = await this.auth.register(body, req.ip);
    return {
      confirmationRequired: result.confirmationRequired,
      message: result.confirmationRequired
        ? "Check your email to confirm your account."
        : "Your account has been created. You can now sign in.",
    };
  }

  // Retained for non-browser API clients. The web app authenticates directly with
  // Supabase Auth and does not create an API cookie session.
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
    const tokens = await this.auth.refresh(token);
    this.setCookies(res, tokens.accessToken, tokens.refreshToken);
    return { user: tokens.user };
  }

  @Post("logout")
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.kredik_access);
    res.clearCookie("kredik_access", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" });
    res.clearCookie("kredik_refresh", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" });
    return { success: true };
  }

  @Post("forgot-password")
  @Throttle({ default: { limit: 3, ttl: 900_000 } })
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    await this.auth.forgotPassword(body.email);
    return { success: true, message: "If an account exists for that email, a recovery link has been sent." };
  }

  @Post("reset-password")
  @Throttle({ default: { limit: 5, ttl: 900_000 } })
  async resetPassword(@Body() body: ResetPasswordDto, @Req() req: Request) {
    if (body.password !== body.confirmPassword) throw new BadRequestException("Passwords do not match.");
    const token = req.cookies?.kredik_access ?? req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) throw new UnauthorizedException("A valid recovery session is required.");
    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    if (!url || !anonKey) throw new BadRequestException("Authentication service is not configured.");
    const response = await fetch(`${url}/auth/v1/user`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, apikey: anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ password: body.password }),
    });
    if (!response.ok) throw new UnauthorizedException("The recovery session is invalid or expired.");
    return { success: true, message: "Your password was updated." };
  }

  private setCookies(res: Response, accessToken: string, refreshToken: string) {
    const options = { httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: "/" };
    res.cookie("kredik_access", accessToken, { ...options, maxAge: 15 * 60 * 1000 });
    res.cookie("kredik_refresh", refreshToken, { ...options, maxAge: 7 * 24 * 60 * 60 * 1000 });
  }
}
