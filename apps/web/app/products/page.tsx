import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LOAN_PRODUCTS } from "@kredik/shared";
import { SiteHeader } from "@/components/layout/site-header";
import { kes } from "@/lib/format";

export default function ProductsPage() {
  return <>
    <SiteHeader />
    <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Loan products</p>
      <h1 className="mt-2 text-3xl font-extrabold text-forest sm:text-4xl">Choose the option that fits your plans.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Explore six illustrative products. Use the calculator to review estimates before starting a demo application.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {LOAN_PRODUCTS.map((product) => <article key={product.code} className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-card">
          <h2 className="text-xl font-extrabold text-forest">{product.name}</h2>
          <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{product.description}</p>
          <p className="mt-4 text-sm font-bold text-forest">{kes(product.minAmount)} – {kes(product.maxAmount)}</p>
          <p className="mt-1 text-xs text-slate-500">{product.minMonths}–{product.maxMonths} months · {(product.annualRate * 100).toFixed(0)}% p.a. reducing balance</p>
          <div className="mt-auto flex gap-2 pt-5">
            <Link href={`/products/${product.code}`} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-forest/15 px-3 text-xs font-bold text-forest hover:bg-mist">Details</Link>
            <Link href={`/apply?product=${product.code}`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full bg-forest px-3 text-xs font-bold text-white hover:bg-[#082e23]">Apply <ArrowRight size={14} /></Link>
          </div>
        </article>)}
      </div>
      <Link href="/calculator" className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#EAF2ED] px-5 text-sm font-bold text-forest">Open loan calculator <ArrowRight size={16} /></Link>
    </main>
    <footer className="border-t border-slate-100 px-5 py-6 text-center text-xs text-slate-500"><Link href="/terms" className="font-semibold hover:text-forest">Terms</Link><span className="mx-3">·</span><Link href="/privacy" className="font-semibold hover:text-forest">Privacy</Link></footer>
  </>;
}
