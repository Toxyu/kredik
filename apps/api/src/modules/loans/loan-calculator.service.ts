import { Injectable } from "@nestjs/common";
import { calculateReducingBalanceLoan, LoanQuote } from "@kredik/shared";

@Injectable()
export class LoanCalculatorService {
  calculate(principal: number, annualRate: number, months: number, processingFeeRate: number): LoanQuote {
    return calculateReducingBalanceLoan(principal, annualRate, months, processingFeeRate);
  }
}
