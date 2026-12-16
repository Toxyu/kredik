import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, Min, MinLength } from "class-validator";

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

  @IsUUID("4")
  idempotencyKey!: string;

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
