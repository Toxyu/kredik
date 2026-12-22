"use client";
import { useMemo, useState } from "react";
import { calculateReducingBalanceLoan } from "@kredik/shared";
import { kes } from "@/lib/format";

interface Product {
  id: string; code: string; name: string; description: string;
  minAmount: string | number; maxAmount: string | number;
  annualRate: string | number; processingFeeRate: string | number;
  insuranceFeeRate: string | number; exciseDutyRate: string | number;
  minMonths: number; maxMonths: number;
}
export function LoanCalculator({ products }: { products: Product[] }) {
  const [productCode, setProductCode] = useState(products[0]?.code ?? "");
  const [amount, setAmount] = useState(() => Number(products[0]?.minAmount ?? 0));
  const [months, setMonths] = useState(products[0]?.minMonths ?? 1);
  const product = products.find((item) => item.code === productCode) ?? products[0] ?? null;
  const quote = useMemo(() => product && amount > 0
    ? calculateReducingBalanceLoan(amount, Number(product.annualRate), months, Number(product.processingFeeRate), Number(product.insuranceFeeRate), Number(product.exciseDutyRate))
    : null, [amount, months, product]);
  if (!product || !quote) return <section className="rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-card"><p className="text-sm font-bold text-forest">Loan estimates are currently unavailable.</p><p className="mt-2 text-xs leading-5 text-slate-500">A calculator appears only when KREDIK has reviewed and activated a real product.</p></section>;

  function chooseProduct(code: string) {
    const next = products.find((item) => item.code === code);
    if (!next) return;
    setProductCode(next.code); setAmount(Number(next.minAmount)); setMonths(next.minMonths);
  }
  const minAmount = Number(product.minAmount);
  const maxAmount = Number(product.maxAmount);
  const validMonths = Math.min(product.maxMonths, Math.max(product.minMonths, months));

  return <section className="rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-card sm:p-7" aria-label="Loan calculator">
    <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-gold">Plan with confidence</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight text-forest">Your loan, clearly.</h2></div><span className="rounded-full bg-[#EAF2ED] px-3 py-1.5 text-xs font-bold text-forest">No obligation</span></div>
    <label className="mt-6 block text-sm font-semibold text-slate-700" htmlFor="calculator-product">Choose a loan</label>
    <select id="calculator-product" value={product.code} onChange={(event) => chooseProduct(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-forest focus:ring-2 focus:ring-forest/10">{products.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select>
    <div className="mt-5 flex items-center justify-between"><label htmlFor="amount" className="text-sm font-semibold text-slate-700">Amount</label><span className="text-xl font-extrabold text-forest">{kes(amount)}</span></div>
    <input id="amount" type="range" min={minAmount} max={maxAmount} step={1000} value={Math.min(maxAmount, Math.max(minAmount, amount))} onChange={(event) => setAmount(Number(event.target.value))} className="mt-3 w-full accent-forest" />
    <div className="flex justify-between text-xs text-slate-400"><span>{kes(minAmount)}</span><span>{kes(maxAmount)}</span></div>
    <div className="mt-5 flex items-center justify-between"><label htmlFor="tenure" className="text-sm font-semibold text-slate-700">Repayment period</label><span className="font-bold text-forest">{validMonths} {validMonths === 1 ? "month" : "months"}</span></div>
    <input id="tenure" type="range" min={product.minMonths} max={product.maxMonths} value={validMonths} onChange={(event) => setMonths(Number(event.target.value))} className="mt-3 w-full accent-forest" />
    <div className="mt-6 rounded-2xl bg-[#F5F8F6] p-4 sm:p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Estimated monthly repayment</p><p className="mt-1 text-3xl font-extrabold tracking-tight text-forest">{kes(quote.monthlyPayment)}<span className="ml-1 text-sm font-medium text-slate-500">/ month</span></p><div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-sm"><div><p className="text-xs text-slate-500">Total interest</p><p className="mt-1 font-bold">{kes(quote.totalInterest)}</p></div><div><p className="text-xs text-slate-500">Processing fee</p><p className="mt-1 font-bold">{kes(quote.processingFee)}</p></div><div><p className="text-xs text-slate-500">Insurance fee</p><p className="mt-1 font-bold">{kes(quote.insuranceFee)}</p></div><div><p className="text-xs text-slate-500">Excise duty ({(Number(product.exciseDutyRate) * 100).toFixed(0)}%)</p><p className="mt-1 font-bold">{kes(quote.exciseDuty)}</p></div><div><p className="text-xs text-slate-500">Upfront fees + tax</p><p className="mt-1 font-bold">{kes(quote.totalFees)}</p></div><div><p className="text-xs text-slate-500">Estimated amount received</p><p className="mt-1 font-bold">{kes(quote.netDisbursement)}</p></div><div className="col-span-2 flex justify-between border-t border-slate-200 pt-3"><span className="font-semibold text-slate-600">Total payable</span><span className="font-extrabold text-forest">{kes(quote.totalPayable)}</span></div></div></div>
    <p className="mt-3 text-[11px] leading-5 text-slate-500">Illustration uses reducing-balance interest at {(Number(product.annualRate) * 100).toFixed(2)}% p.a. Excise duty is estimated at {(Number(product.exciseDutyRate) * 100).toFixed(0)}% of the processing fee. Insurance is shown separately. VAT is not assumed; only applicable statutory taxes are included. Final terms are subject to approval.</p>
  </section>;
}
