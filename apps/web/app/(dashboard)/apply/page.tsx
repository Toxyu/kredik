"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, FileText, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { calculateReducingBalanceLoan, LOAN_PRODUCTS, LoanProductCode } from "@kredik/shared";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { kes } from "@/lib/format";

export default function ApplyPage() {
  const router = useRouter();
  const [productCode, setProductCode] = useState<LoanProductCode>("CIVIL_SERVANT");
  const [amount, setAmount] = useState(150_000);
  const [months, setMonths] = useState(12);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const product = LOAN_PRODUCTS.find((item) => item.code === productCode)!;
  const quote = useMemo(() => calculateReducingBalanceLoan(amount, product.annualRate, months, product.processingFeeRate), [amount, months, product]);
  useEffect(() => {
    const requestedCode = new URLSearchParams(window.location.search).get("product");
    const requestedProduct = LOAN_PRODUCTS.find((item) => item.code === requestedCode);
    if (requestedProduct) {
      setProductCode(requestedProduct.code);
      setAmount(requestedProduct.minAmount);
      setMonths(requestedProduct.minMonths);
    }
  }, []);
  function chooseProduct(code: LoanProductCode) {
    const next = LOAN_PRODUCTS.find((item) => item.code === code)!;
    setProductCode(code); setAmount(Math.max(next.minAmount, Math.min(next.maxAmount, amount))); setMonths(next.minMonths);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    const form = new FormData(event.currentTarget);
    try {
      const productCodeMap: Record<LoanProductCode, string> = {
        CIVIL_SERVANT: "CHECKOFF",
        SALARY_ADVANCE: "SALARY_ADVANCE",
        SME: "SME",
        ASSET_FINANCE: "LOGBOOK",
        AGRI: "AGRI",
        EMERGENCY: "EMERGENCY",
      };
      const supabase = createSupabaseBrowserClient();
      const { data: loanId, error } = await supabase.rpc("create_loan_with_schedule", {
        p_product_code: productCodeMap[productCode],
        p_amount_cents: Math.round(amount * 100),
        p_tenure_months: months,
        p_employer: String(form.get("employer") ?? ""),
        p_payroll_number: String(form.get("payrollNumber") ?? ""),
        p_ministry: String(form.get("employer") ?? ""),
        p_basic_pay_cents: productCode === "CIVIL_SERVANT" ? Math.round(Number(form.get("basicSalary")) * 100) : null,
        p_net_pay_cents: productCode === "CIVIL_SERVANT" ? Math.round(Number(form.get("netSalary")) * 100) : null,
        p_purpose: String(form.get("purpose")),
        p_idempotency_key: crypto.randomUUID(),
      });
      if (error) throw new Error(error.message);
      setSuccess(`Your application ${String(loanId)} is with our team for review.`);
      setTimeout(() => router.push("/loans"), 1500);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn’t submit your application."); }
    finally { setBusy(false); }
  }
  return <DashboardShell><Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-forest"><ArrowLeft size={16} /> Back to overview</Link><div className="mt-5"><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">A good place to start</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-forest">Apply for a loan</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Choose what suits you. You’ll see the estimated repayment before sending your application.</p></div>
    <form onSubmit={submit} className="mt-7 grid items-start gap-5 lg:grid-cols-[1.1fr_.9fr]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">1. Choose a loan</h2><div className="mt-4 space-y-3">{LOAN_PRODUCTS.map((item) => <button type="button" key={item.code} onClick={() => chooseProduct(item.code)} className={`w-full rounded-xl border p-4 text-left transition ${productCode === item.code ? "border-forest bg-[#F5F8F6] ring-1 ring-forest" : "border-slate-200 hover:border-forest/30"}`}><div className="flex justify-between gap-3"><div><p className="text-sm font-bold text-forest">{item.name}</p><p className="mt-1 text-xs leading-5 text-slate-500">{item.description}</p></div>{productCode === item.code && <Check size={18} className="shrink-0 text-forest" />}</div></button>)}</div></section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">2. Set your amount and period</h2><div className="mt-5 flex justify-between text-sm"><label htmlFor="apply-amount" className="font-semibold text-slate-600">Loan amount</label><span className="font-extrabold text-forest">{kes(amount)}</span></div><input id="apply-amount" type="range" min={product.minAmount} max={product.maxAmount} step={1000} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="mt-3 w-full accent-forest" /><div className="flex justify-between text-[11px] text-slate-400"><span>{kes(product.minAmount)}</span><span>{kes(product.maxAmount)}</span></div><div className="mt-5 flex justify-between text-sm"><label htmlFor="apply-tenure" className="font-semibold text-slate-600">Repayment period</label><span className="font-bold text-forest">{months} months</span></div><input id="apply-tenure" type="range" min={product.minMonths} max={product.maxMonths} value={months} onChange={(event) => setMonths(Number(event.target.value))} className="mt-3 w-full accent-forest" /></section>
        {productCode === "CIVIL_SERVANT" && <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">3. Payroll checkoff details</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600 sm:col-span-2">Employer / Ministry<input name="employer" required className="field-control" placeholder="e.g. Teachers Service Commission (TSC)" /></label><label className="text-xs font-semibold text-slate-600">Payroll number<input name="payrollNumber" required className="field-control" placeholder="Payroll number" /></label><label className="text-xs font-semibold text-slate-600">Net monthly salary (KES)<input name="netSalary" type="number" min="0" required className="field-control" placeholder="85,000" /></label><label className="text-xs font-semibold text-slate-600 sm:col-span-2">Basic monthly salary (KES)<input name="basicSalary" type="number" min="0" required className="field-control" placeholder="110,000" /></label></div><p className="mt-3 text-xs leading-5 text-slate-500">We check that your remaining net pay after the estimated deduction is at least one-third of your basic salary.</p></section>}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">{productCode === "CIVIL_SERVANT" ? "4." : "3."} Tell us what it’s for</h2><textarea name="purpose" required minLength={8} rows={3} className="mt-4 w-full rounded-xl border border-slate-200 p-4 text-sm outline-none focus:border-forest focus:ring-2 focus:ring-forest/10" placeholder="For example: school fees, stock for my shop, or a family expense." /><div className="mt-4 flex gap-3 rounded-xl bg-[#F8F5E9] p-3"><FileText size={18} className="mt-0.5 shrink-0 text-gold" /><p className="text-xs leading-5 text-slate-600"><strong>Supporting documents:</strong> {product.requirements.join(", ")}. Secure document upload is not enabled in this demo, so please do not send sensitive files.</p></div><label className="mt-4 flex cursor-pointer items-start gap-3 text-xs leading-5 text-slate-600"><input name="termsAccepted" type="checkbox" required className="mt-1 accent-forest" /><span>I have reviewed the estimate and consent to KREDIK processing this application under the <Link href="/support" className="font-bold text-forest underline">privacy notice</Link>.</span></label></section>
      </div>
      <aside className="sticky top-[84px] rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-gold">Your estimate</p><h2 className="mt-1 text-lg font-extrabold text-forest">{product.name}</h2></div><ShieldCheck size={22} className="text-forest" /></div><p className="mt-6 text-xs text-slate-500">Estimated monthly repayment</p><p className="mt-1 text-3xl font-extrabold text-forest">{kes(quote.monthlyPayment)}</p><div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm"><div className="flex justify-between"><span className="text-slate-500">Loan amount</span><strong>{kes(amount)}</strong></div><div className="flex justify-between"><span className="text-slate-500">Interest, reducing balance</span><strong>{kes(quote.totalInterest)}</strong></div><div className="flex justify-between"><span className="text-slate-500">Processing fee</span><strong>{kes(quote.processingFee)}</strong></div><div className="flex justify-between border-t border-slate-100 pt-3"><span className="font-bold text-slate-700">Total payable</span><strong className="text-forest">{kes(quote.totalPayable)}</strong></div></div><p className="mt-4 text-[11px] leading-5 text-slate-500">Illustrative only; final offer may differ after assessment.</p>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}{success && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-xs text-green-800">{success}</p>}<Button type="submit" disabled={busy} className="mt-5 w-full">Submit application <ArrowRight size={16} /></Button><div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-slate-400"><ShieldCheck size={13} /> Your application is securely handled</div></aside>
    </form>
  </DashboardShell>;
}
