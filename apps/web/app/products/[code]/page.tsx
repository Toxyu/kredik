import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { calculateReducingBalanceLoan, LOAN_PRODUCTS } from "@kredik/shared";
import { SiteHeader } from "@/components/layout/site-header";
import { kes } from "@/lib/format";

export function generateStaticParams() {
  return LOAN_PRODUCTS.map((product) => ({ code: product.code }));
}

export default async function ProductDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const product = LOAN_PRODUCTS.find((item) => item.code === code);
  if (!product) notFound();
  const months = product.minMonths;
  const quote = calculateReducingBalanceLoan(product.minAmount, product.annualRate, months, product.processingFeeRate);

  return <>
    <SiteHeader />
    <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
      <Link href="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-forest"><ArrowLeft size={16} /> All products</Link>
      <p className="mt-7 text-xs font-bold uppercase tracking-[.16em] text-gold">Loan product</p>
      <h1 className="mt-2 text-3xl font-extrabold text-forest sm:text-4xl">{product.name}</h1>
      <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">{product.description}</p>
      <div className="mt-7 grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6">
          <h2 className="font-extrabold text-forest">Eligibility and documents</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Eligibility is assessed after identity, affordability and supporting information are reviewed. Meeting product limits does not guarantee approval.</p>
          <ul className="mt-4 list-inside list-disc space-y-2 text-sm text-slate-600">{product.requirements.map((requirement) => <li key={requirement}>{requirement}</li>)}</ul>
          <h2 className="mt-7 font-extrabold text-forest">Illustrative fees</h2>
          <dl className="mt-3 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between py-3"><dt className="text-slate-500">Interest rate</dt><dd className="font-bold">{(product.annualRate * 100).toFixed(1)}% p.a. reducing balance</dd></div>
            <div className="flex justify-between py-3"><dt className="text-slate-500">Processing fee</dt><dd className="font-bold">{(product.processingFeeRate * 100).toFixed(1)}% of principal</dd></div>
            <div className="flex justify-between py-3"><dt className="text-slate-500">Amount range</dt><dd className="font-bold">{kes(product.minAmount)} – {kes(product.maxAmount)}</dd></div>
            <div className="flex justify-between py-3"><dt className="text-slate-500">Tenure range</dt><dd className="font-bold">{product.minMonths} – {product.maxMonths} months</dd></div>
          </dl>
        </section>
        <aside className="rounded-2xl bg-forest p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-wide text-[#E1C65F]">Example estimate</p>
          <p className="mt-2 text-sm text-white/70">{kes(product.minAmount)} over {months} {months === 1 ? "month" : "months"}</p>
          <p className="mt-5 text-xs text-white/65">Estimated monthly repayment</p><p className="mt-1 text-3xl font-extrabold">{kes(quote.monthlyPayment)}</p>
          <div className="mt-5 space-y-3 border-t border-white/15 pt-4 text-sm"><div className="flex justify-between"><span className="text-white/65">Interest</span><span>{kes(quote.totalInterest)}</span></div><div className="flex justify-between"><span className="text-white/65">Processing fee</span><span>{kes(quote.processingFee)}</span></div><div className="flex justify-between font-bold"><span>Total payable</span><span>{kes(quote.totalPayable)}</span></div></div>
          <p className="mt-4 text-[11px] leading-5 text-white/60">Illustration only; it is not an offer or approval. Final pricing and eligibility require formal review.</p>
          <Link href={`/apply?product=${product.code}`} className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-forest">Apply in demo <ArrowRight size={16} /></Link>
        </aside>
      </div>
    </main>
  </>;
}
