import { Transform } from "class-transformer";
import { IsBoolean, IsEmail, IsOptional, IsString, Matches, MinLength } from "class-validator";

export function normalizeKenyanPhone(value: unknown): string | unknown {
  if (typeof value !== "string") return value;
  const digits = value.trim().replace(/[\s()-]/g, "");
  if (digits.startsWith("+254")) return `+254${digits.slice(4)}`;
  if (/^254/.test(digits)) return `+${digits}`;
  if (/^0[17]\d{8}$/.test(digits)) return `+254${digits.slice(1)}`;
  return digits;
}

export class RegisterDto {
  @Transform(({ value }) => typeof value === "string" ? value.trim() : value)
  @IsString()
  @MinLength(2)
  firstName!: string;

  @Transform(({ value }) => typeof value === "string" ? value.trim() : value)
  @IsString()
  @MinLength(2)
  lastName!: string;

  @Transform(({ value }) => typeof value === "string" ? value.trim().toLowerCase() : value)
  @IsEmail()
  email!: string;

  @Transform(({ value }) => normalizeKenyanPhone(value))
  @Matches(/^\+254[17]\d{8}$/, { message: "Enter a valid Kenyan mobile number." })
  phone!: string;

  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/, {
    message: "Password must contain upper-case, lower-case and numeric characters.",
  })
  @MinLength(10)
  password!: string;

  @IsString()
  confirmPassword!: string;

  @IsBoolean()
  consent!: boolean;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class RefreshDto {
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class ForgotPasswordDto {
  @Transform(({ value }) => typeof value === "string" ? value.trim().toLowerCase() : value)
  @IsEmail()
  email!: string;
}
