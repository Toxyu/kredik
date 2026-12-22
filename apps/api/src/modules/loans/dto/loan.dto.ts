import { applyDecorators } from "@nestjs/common";
import { Transform } from "class-transformer";
import { Equals, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Matches, Max, Min, MinLength } from "class-validator";
import { normalizeKenyanPhone } from "../../auth/auth.dto";

const ContactName = () => applyDecorators(
  Transform(({ value }) => typeof value === "string" ? value.normalize("NFC").trim().replace(/ {2,}/g, " ") : value),
  IsString(),
  Length(2, 100),
  Matches(/^\p{L}[\p{L}\p{M} .'’-]*$/u, { message: "$property may contain only letters, spaces, apostrophes, periods and hyphens." }),
);

const ContactPhone = () => applyDecorators(
  Transform(({ value }) => normalizeKenyanPhone(value)),
  Matches(/^\+254[17]\d{8}$/, { message: "$property must be a valid Kenyan mobile number." }),
);

export class ApplyLoanDto {
  @IsString()
  productCode!: string;

  @IsNumber()
  @Min(1000)
  amount!: number;

  @IsInt()
  @Min(1)
  @Max(120)
  tenureMonths!: number;

  @IsString()
  @MinLength(8)
  purpose!: string;

  @IsBoolean()
  termsAccepted!: boolean;

  @ContactName() nextOfKinName!: string;
  @ContactPhone() nextOfKinPhone!: string;
  @ContactName() witness1Name!: string;
  @ContactPhone() witness1Phone!: string;
  @ContactName() witness2Name!: string;
  @ContactPhone() witness2Phone!: string;

  @IsBoolean()
  @Equals(true, { message: "Confirm permission to provide next-of-kin and witness contact details." })
  contactsConsent!: boolean;

  @IsOptional()
  @IsString()
  employer?: string;

  @IsOptional()
  @IsString()
  payrollNumber?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  netSalary?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  basicSalary?: number;
}

export class ReviewLoanDto {
  @IsIn(["APPROVED", "REJECTED"])
  status!: "APPROVED" | "REJECTED";

  @IsOptional()
  @IsString()
  officerNote?: string;
}

export class PaymentDto {
  @IsNumber()
  @Min(1)
  amount!: number;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;

  @IsOptional()
  @IsString()
  mpesaCode?: string;
}

export class DisburseDto {
  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}
