import Link from "next/link";
import { ArrowRight, BadgeCheck, BriefcaseBusiness, Check, CircleAlert, Clock3, HandCoins, ShieldCheck, Sparkles, Tractor, TrendingUp } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { LoanCalculator } from "@/components/loans/loan-calculator";
import { LOAN_PRODUCTS } from "@kredik/shared";

const icons = [HandCoins, TrendingUp, Clock3, BriefcaseBusiness, Tractor, CircleAlert];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#F6F8F6]">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:py-24">
            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-forest/10 bg-white px-3.5 py-2 text-xs font-bold text-forest shadow-sm"><Sparkles size={14} className="text-gold" /> Finance for the people building Kenya</span>
              <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-[-.045em] text-forest sm:text-5xl lg:text-[60px]">A little support can move you <span className="text-gold">forward.</span></h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">Whether it’s a new biashara, a family milestone or simply making payday feel closer — meet clear, thoughtful credit made for Kenya.</p>
              <div className="mt-8 flex flex-wrap gap-3"><Link href="/register" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-forest px-5 font-bold text-white shadow-sm hover:bg-[#082e23]">Find your loan <ArrowRight size={17} /></Link><a href="#how-it-works" className="inline-flex min-h-12 items-center rounded-xl border border-forest/15 bg-white px-5 font-bold text-forest hover:bg-forest/5">How it works</a></div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-500"><span className="inline-flex items-center gap-1.5"><ShieldCheck size={16} className="text-forest" /> Your details stay protected</span><span className="inline-flex items-center gap-1.5"><Check size={16} className="text-forest" /> Clear terms, no surprises</span></div>
            </div>
            <div className="relative">
              <div className="absolute -right-10 -top-10 size-44 rounded-full bg-[#EAE2C7]/70 blur-3xl" />
              <div className="relative"><LoanCalculator /></div>
              <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-card sm:block"><div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-full bg-[#E8F3EB] text-forest"><BadgeCheck size={20} /></div><div><p className="text-xs text-slate-500">Your credit journey</p><p className="text-sm font-bold text-forest">Built around you</p></div></div></div>
            </div>
          </div>
        </section>
        <section id="products" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-gold">Find your fit</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-forest sm:text-4xl">Credit for real life in Kenya.</h2><p className="mt-4 leading-7 text-slate-600">Choose what fits your plans. We’ll show you what repayment looks like before you apply.</p></div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {LOAN_PRODUCTS.map((product, index) => { const Icon = icons[index]; return <article key={product.code} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-card"><div className="grid size-12 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><Icon size={22} /></div><h3 className="mt-5 text-xl font-extrabold text-forest">{product.name}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{product.description}</p><p className="mt-4 text-xs text-slate-500">From {product.minMonths} {product.minMonths === 1 ? "month" : "months"} · {(product.annualRate * 100).toFixed(0)}% p.a. reducing balance</p><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-sm font-bold text-forest">Up to KES {new Intl.NumberFormat("en-KE").format(product.maxAmount)}</span><Link href={`/products/${product.code}`} className="grid size-10 place-items-center rounded-full bg-forest text-white hover:bg-[#082e23]" aria-label={`View ${product.name}`}><ArrowRight size={17} /></Link></div></article>; })}
          <div className="mt-8 text-center"><Link href="/products" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-forest/15 px-5 text-sm font-bold text-forest hover:bg-mist">Compare all loan products <ArrowRight size={16} /></Link></div>
          </div>
        </section>
        <section id="how-it-works" className="bg-[#F6F8F6]">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-gold">Simple by design</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-forest">From plan to progress.</h2><p className="mt-4 leading-7 text-slate-600">We’ll be clear at every step — no confusing jargon, no hidden surprises.</p></div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">{[{ no: "01", title: "Tell us about you", copy: "Create an account and securely share the details we need to understand your plans." }, { no: "02", title: "See your options", copy: "Choose an amount and repayment period that works for your monthly budget." }, { no: "03", title: "Move forward", copy: "Track your application and repayments from one simple dashboard." }].map((item) => <div key={item.no} className="rounded-2xl bg-white p-6"><span className="text-sm font-extrabold tracking-widest text-gold">{item.no}</span><h3 className="mt-4 text-lg font-extrabold text-forest">{item.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{item.copy}</p></div>)}</div>
          </div>
        </section>
        <section id="trust" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-8 rounded-[28px] bg-forest p-7 text-white sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#E1C65F]">A more human kind of finance</p><h2 className="mt-3 max-w-2xl text-3xl font-extrabold tracking-tight">Built on clarity. Made for your next chapter.</h2><p className="mt-4 max-w-2xl text-sm leading-6 text-white/75">We believe financial support should feel straightforward and respectful. Your application is reviewed with care, and every cost is shown before you agree.</p></div><div className="flex max-w-sm items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-4"><ShieldCheck size={24} className="shrink-0 text-[#E1C65F]" /><p className="text-xs leading-5 text-white/80"><strong className="text-white">Demo platform.</strong> KREDIK is a product demonstration and is not represented as a CBK-licensed institution. No real funds are moved.</p></div></div>
        </section>
        <footer className="border-t border-slate-100"><div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8"><span>© 2026 KREDIK Financial Services · Made with care in Kenya</span><span>Support: help@kredik.co.ke · +254 700 000 111</span><span className="flex gap-4"><Link href="/terms" className="hover:text-forest">Terms</Link><Link href="/privacy" className="hover:text-forest">Privacy</Link><Link href="/calculator" className="hover:text-forest">Calculator</Link></span></div></footer>
      </main>
    </>
  );
}
