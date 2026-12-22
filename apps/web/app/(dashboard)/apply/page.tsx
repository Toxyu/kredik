"use client";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ShieldCheck, RefreshCw, FileDown } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { calculateReducingBalanceLoan } from "@kredik/shared";
import { api } from "@/lib/api";
import { kes } from "@/lib/format";

interface Product {
  id: string; code: string; name: string; description: string;
  minAmount: string | number; maxAmount: string | number;
  annualRate: string | number; processingFeeRate: string | number;
  insuranceFeeRate: string | number; exciseDutyRate: string | number;
  minMonths: number; maxMonths: number;
}
export default function ApplyPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [productCode, setProductCode] = useState("");
  const [amount, setAmount] = useState(0);
  const [months, setMonths] = useState(1);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true); setProductsError("");
    try {
      const result = await api<Product[]>("/loans/products");
      if (!Array.isArray(result)) throw new Error("The product service returned an invalid response.");
      setProducts(result);
      const first = result[0];
      if (first) { setProductCode(first.code); setAmount(Number(first.minAmount)); setMonths(first.minMonths); }
      else { setProductCode(""); setAmount(0); setMonths(1); }
    } catch (reason) {
      setProducts(null);
      setProductsError(reason instanceof Error ? reason.message : "Loan products could not be loaded.");
    } finally { setProductsLoading(false); }
  }, []);
  useEffect(() => { void loadProducts(); }, [loadProducts]);
  const product = products?.find((item) => item.code === productCode) ?? null;
  const isCheckoff = product?.code === "CIVIL_SERVANT" || product?.code === "CHECKOFF";
  const quote = useMemo(() => product && amount > 0
    ? calculateReducingBalanceLoan(amount, Number(product.annualRate), months, Number(product.processingFeeRate), Number(product.insuranceFeeRate), Number(product.exciseDutyRate))
    : null, [amount, months, product]);

  function chooseProduct(code: string) {
    const next = products?.find((item) => item.code === code);
    if (!next) return;
    setProductCode(next.code); setAmount(Number(next.minAmount)); setMonths(next.minMonths);
  }

  function downloadQuotePdf() {
    if (!product || !quote) return;
    window.print();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || busy) return;
    setBusy(true); setError(""); setSuccess("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await api<{ id: string; status: string }>("/loans", { method: "POST", body: JSON.stringify({
        productCode: product.code, amount, tenureMonths: months, purpose: String(form.get("purpose")),
        termsAccepted: form.get("termsAccepted") === "on",
        nextOfKinName: String(form.get("nextOfKinName") ?? ""), nextOfKinPhone: String(form.get("nextOfKinPhone") ?? ""),
        witness1Name: String(form.get("witness1Name") ?? ""), witness1Phone: String(form.get("witness1Phone") ?? ""),
        witness2Name: String(form.get("witness2Name") ?? ""), witness2Phone: String(form.get("witness2Phone") ?? ""),
        contactsConsent: form.get("contactsConsent") === "on",
        ...(["CIVIL_SERVANT", "CHECKOFF"].includes(product.code) ? { employer: form.get("employer"), payrollNumber: form.get("payrollNumber"), netSalary: Number(form.get("netSalary")), basicSalary: Number(form.get("basicSalary")) } : {}),
      }) });
      setSuccess(`Your application has been recorded with status: ${response.status.replaceAll("_", " ")}.`);
      window.setTimeout(() => router.push("/loans"), 1200);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We couldn’t submit your application.");
    } finally { setBusy(false); }
  }

  return <DashboardShell>
    <style jsx global>{`
      @media print {
        @page { size: A4; margin: 14mm; }
        body * { visibility: hidden !important; }
        #loan-quote-print, #loan-quote-print * { visibility: visible !important; }
        #loan-quote-print { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; max-width: none !important; border: 0 !important; box-shadow: none !important; }
        #loan-quote-print .quote-print-hide { display: none !important; }
      }
    `}</style>
    <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-forest"><ArrowLeft size={16} /> Back to overview</Link>
    <div className="mt-5"><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Account services</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-forest">Apply for a loan</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Available products and terms are retrieved from KREDIK’s configured product records.</p></div>
    {productsLoading ? <div role="status" className="mt-7 space-y-3 rounded-2xl bg-white p-6"><div className="h-5 w-48 animate-pulse rounded bg-slate-100" /><div className="h-16 animate-pulse rounded bg-slate-100" /><div className="h-16 animate-pulse rounded bg-slate-100" /></div>
    : productsError ? <div role="alert" className="mt-7 rounded-2xl border border-red-200 bg-white p-6"><p className="font-bold text-red-800">Loan products are unavailable</p><p className="mt-2 text-sm text-slate-600">{productsError}</p><button onClick={() => void loadProducts()} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white"><RefreshCw size={15} /> Retry</button></div>
    : !products?.length ? <div className="mt-7 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><h2 className="font-extrabold text-forest">No loan products are currently available</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">A product appears here only after its terms have been reviewed and activated.</p><Link href="/support" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-forest px-5 text-sm font-bold text-white">Get support</Link></div>
    : product && quote ? <form onSubmit={submit} className="mt-7 grid items-start gap-5 lg:grid-cols-[1.1fr_.9fr]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">1. Choose a loan product</h2><div className="mt-4 space-y-3">{products.map((item) => <button type="button" key={item.code} onClick={() => chooseProduct(item.code)} className={`w-full rounded-xl border p-4 text-left transition ${productCode === item.code ? "border-forest bg-[#F5F8F6] ring-1 ring-forest" : "border-slate-200 hover:border-forest/30"}`}><div className="flex justify-between gap-3"><div><p className="text-sm font-bold text-forest">{item.name}</p><p className="mt-1 text-xs leading-5 text-slate-500">{item.description}</p></div>{productCode === item.code && <Check size={18} className="shrink-0 text-forest" />}</div></button>)}</div></section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">2. Set your amount and period</h2><div className="mt-5 flex justify-between text-sm"><label htmlFor="apply-amount" className="font-semibold text-slate-600">Loan amount</label><span className="font-extrabold text-forest">{kes(amount)}</span></div><input id="apply-amount" type="range" min={Number(product.minAmount)} max={Number(product.maxAmount)} step={100} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="mt-3 w-full accent-forest" /><div className="flex justify-between text-[11px] text-slate-400"><span>{kes(Number(product.minAmount))}</span><span>{kes(Number(product.maxAmount))}</span></div><div className="mt-5 flex justify-between text-sm"><label htmlFor="apply-tenure" className="font-semibold text-slate-600">Repayment period</label><span className="font-bold text-forest">{months} months</span></div><input id="apply-tenure" type="range" min={product.minMonths} max={product.maxMonths} value={months} onChange={(event) => setMonths(Number(event.target.value))} className="mt-3 w-full accent-forest" /></section>
        {isCheckoff && <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">3. Payroll checkoff details</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600 sm:col-span-2">Employer / Ministry<input name="employer" required className="field-control" /></label><label className="text-xs font-semibold text-slate-600">Payroll number<input name="payrollNumber" required className="field-control" /></label><label className="text-xs font-semibold text-slate-600">Net monthly salary (KES)<input name="netSalary" type="number" min="0" required className="field-control" /></label><label className="text-xs font-semibold text-slate-600 sm:col-span-2">Basic monthly salary (KES)<input name="basicSalary" type="number" min="0" required className="field-control" /></label></div></section>}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">Next of kin and witnesses</h2><p className="mt-2 text-xs leading-5 text-slate-500">Required for every loan category. These third-party details are encrypted before they are stored.</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Next of kin full name<input name="nextOfKinName" required minLength={2} maxLength={100} autoComplete="off" className="field-control" /></label><label className="text-xs font-semibold text-slate-600">Next of kin phone (+254…)<input name="nextOfKinPhone" required pattern="\+254[17][0-9]{8}" placeholder="+2547XXXXXXXX" autoComplete="off" className="field-control" /></label><label className="text-xs font-semibold text-slate-600">Witness 1 full name<input name="witness1Name" required minLength={2} maxLength={100} autoComplete="off" className="field-control" /></label><label className="text-xs font-semibold text-slate-600">Witness 1 phone (+254…)<input name="witness1Phone" required pattern="\+254[17][0-9]{8}" placeholder="+2547XXXXXXXX" autoComplete="off" className="field-control" /></label><label className="text-xs font-semibold text-slate-600">Witness 2 full name<input name="witness2Name" required minLength={2} maxLength={100} autoComplete="off" className="field-control" /></label><label className="text-xs font-semibold text-slate-600">Witness 2 phone (+254…)<input name="witness2Phone" required pattern="\+254[17][0-9]{8}" placeholder="+2547XXXXXXXX" autoComplete="off" className="field-control" /></label></div><label className="mt-4 flex cursor-pointer items-start gap-3 text-xs leading-5 text-slate-600"><input name="contactsConsent" type="checkbox" required className="mt-1 accent-forest" /><span>I confirm I have permission to provide these contacts and understand KREDIK will use them only for lawful application verification and servicing.</span></label></section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-forest">{isCheckoff ? "4." : "3."} Application details</h2><textarea name="purpose" required minLength={8} rows={3} className="mt-4 w-full rounded-xl border border-slate-200 p-4 text-sm outline-none focus:border-forest focus:ring-2 focus:ring-forest/10" placeholder="Briefly explain the purpose of this application." /><p className="mt-3 text-xs leading-5 text-slate-500">Supporting documents, if required, will be requested through an approved secure channel.</p><label className="mt-4 flex cursor-pointer items-start gap-3 text-xs leading-5 text-slate-600"><input name="termsAccepted" type="checkbox" required className="mt-1 accent-forest" /><span>I have reviewed the estimate and consent to KREDIK processing this application under the <Link href="/support" className="font-bold text-forest underline">privacy notice</Link>.</span></label></section>
      </div>
      <aside id="loan-quote-print" className="sticky top-[84px] rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-gold">Indicative loan quotation</p><h2 className="mt-1 text-lg font-extrabold text-forest">{product.name}</h2><p className="mt-1 text-[11px] text-slate-500">KES · {months} month term · Prepared {new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(new Date())}</p></div><ShieldCheck size={22} className="text-forest" /></div><p className="mt-6 text-xs text-slate-500">Estimated monthly repayment</p><p className="mt-1 text-3xl font-extrabold text-forest">{kes(quote.monthlyPayment)}</p><div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm"><div className="flex justify-between"><span className="text-slate-500">Loan amount</span><strong>{kes(amount)}</strong></div><div className="flex justify-between"><span className="text-slate-500">Interest, reducing balance</span><strong>{kes(quote.totalInterest)}</strong></div><div className="flex justify-between"><span className="text-slate-500">Processing fee</span><strong>{kes(quote.processingFee)}</strong></div><div className="flex justify-between"><span className="text-slate-500">Insurance fee</span><strong>{kes(quote.insuranceFee)}</strong></div><div className="flex justify-between"><span className="text-slate-500">Excise duty ({(Number(product.exciseDutyRate) * 100).toFixed(0)}%)</span><strong>{kes(quote.exciseDuty)}</strong></div><div className="flex justify-between border-t border-slate-100 pt-3"><span className="text-slate-500">Upfront fees + tax</span><strong>{kes(quote.totalFees)}</strong></div><div className="flex justify-between"><span className="text-slate-500">Estimated amount received</span><strong>{kes(quote.netDisbursement)}</strong></div><div className="flex justify-between border-t border-slate-100 pt-3"><span className="font-bold text-slate-700">Total payable</span><strong className="text-forest">{kes(quote.totalPayable)}</strong></div></div><p className="mt-4 text-[11px] leading-5 text-slate-500">Reducing-balance interest. Fees and excise duty are shown upfront and are not added to monthly instalments. VAT is not assumed; only applicable statutory taxes are included. Illustrative only; final charges depend on a written offer.</p>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}{success && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-xs text-green-800">{success}</p>}<button type="button" onClick={downloadQuotePdf} className="quote-print-hide mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-forest px-4 text-sm font-bold text-forest hover:bg-mist"><FileDown size={16} /> Download quotation PDF</button><p className="mt-2 text-[10px] leading-4 text-slate-400">Your browser’s print dialog will let you save this quotation as a PDF.</p><Button type="submit" disabled={busy} className="quote-print-hide mt-3 w-full">{busy ? "Submitting…" : "Submit application"} <ArrowRight size={16} /></Button></aside>
    </form> : null}
  </DashboardShell>;
}
