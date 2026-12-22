import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, Min, MinLength } from "class-validator";

export class ApplyLoanDto {
  @IsString()
  productCode!: string;

  @IsNumber()
  @Min(100)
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

  @IsString() @MinLength(2) nextOfKinName!: string;
  @Matches(/^\\+254[17]\\d{8}$/) nextOfKinPhone!: string;
  @IsString() @MinLength(2) witness1Name!: string;
  @Matches(/^\\+254[17]\\d{8}$/) witness1Phone!: string;
  @IsString() @MinLength(2) witness2Name!: string;
  @Matches(/^\\+254[17]\\d{8}$/) witness2Phone!: string;
  @IsBoolean() contactsConsent!: boolean;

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
