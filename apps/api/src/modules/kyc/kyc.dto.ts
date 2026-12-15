import { IsBoolean, IsNumber, IsOptional, IsString, Matches, Min, MinLength } from "class-validator";

export class SubmitKycDto {
  @Matches(/^\d{8}$/, { message: "Kenyan National ID must contain 8 digits." })
  nationalId!: string;

  @Matches(/^[A-Z]\d{9}[A-Z]$/, { message: "Enter a valid KRA PIN format." })
  kraPin!: string;

  @Matches(/^\+254[17]\d{8}$/, { message: "Use a Kenyan number in +254XXXXXXXXX format." })
  phone!: string;

  @IsString()
  @MinLength(8)
  selfieReference!: string;

  @IsString()
  @MinLength(8)
  nationalIdPhotoReference!: string;

  @IsBoolean()
  dataConsent!: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyIncome?: number;
}
