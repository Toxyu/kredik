import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { LoanCalculator } from "@/components/loans/loan-calculator";

export default function CalculatorPage() {
  return <>
    <SiteHeader />
    <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Loan calculator</p>
      <h1 className="mt-2 text-3xl font-extrabold text-forest sm:text-4xl">Understand the estimate before you apply.</h1>
      <p className="mt-3 mb-7 text-sm leading-6 text-slate-600">Adjust the loan product, amount and period to see an illustrative reducing-balance estimate.</p>
      <LoanCalculator />
      <p className="mt-5 text-xs leading-5 text-slate-500">This demo estimate is not a loan offer, quote or guarantee. Fees and eligibility are subject to review.</p>
      <Link href="/products" className="mt-5 inline-flex text-sm font-bold text-forest underline underline-offset-4">Compare products</Link>
    </main>
  </>;
}
