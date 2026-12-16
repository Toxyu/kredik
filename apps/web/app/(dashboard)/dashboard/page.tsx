"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, CircleDollarSign, Clock3, FileText, Landmark, ShieldCheck, Wallet } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";
import { kes, shortDate } from "@/lib/format";

interface DashboardUser { firstName: string; lastName: string; kycStatus: string; creditScore: number }
interface DashboardLoan { id: string; status: string; principal: string; monthlyPayment: string; schedule: Array<{ dueDate: string; principalDue: string; interestDue: string; principalPaid: string; interestPaid: string }> }

export default function DashboardPage() {
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [loans, setLoans] = useState<DashboardLoan[]>([]);
  const [dataError, setDataError] = useState("");
  useEffect(() => {
    Promise.all([api<DashboardUser>("/users/me"), api<DashboardLoan[]>("/loans/mine")])
      .then(([me, records]) => { setUser(me); setLoans(records); })
      .catch(() => setDataError("Your account is signed in, but we couldn't load your account data."));
  }, []);
  const activeLoans = loans.filter((loan) => ["ACTIVE", "DISBURSED"].includes(loan.status));
  const borrowed = activeLoans.reduce((sum, loan) => sum + Number(loan.principal), 0);
  const remaining = activeLoans.reduce((sum, loan) => sum + loan.schedule.reduce((owed, line) => owed + Number(line.principalDue) + Number(line.interestDue) - Number(line.principalPaid) - Number(line.interestPaid), 0), 0);
  const nextPayment = useMemo(() => activeLoans.flatMap((loan) => loan.schedule.map((item) => ({ ...item, amount: Number(item.principalDue) + Number(item.interestDue) - Number(item.principalPaid) - Number(item.interestPaid) }))).filter((item) => item.amount > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0], [activeLoans]);
  return <DashboardShell>
    {dataError && <p role="status" className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{dataError}</p>}
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-slate-500">Tuesday, Nairobi · Your account at a glance</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-forest">{user ? `Habari, ${user.firstName}` : "Welcome to KREDIK"}</h1></div><Link href="/apply" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white hover:bg-[#082e23]">Explore a loan <ArrowUpRight size={17} /></Link></div>
    <div className="mt-7 grid gap-4 lg:grid-cols-[1.4fr_.9fr]">
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[26px] bg-gradient-to-br from-forest to-[#176249] p-6 text-white shadow-card sm:p-8">
        <div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-white/70">Your outstanding balance</p><p className="mt-3 text-4xl font-extrabold tracking-tight">{kes(remaining)}</p><p className="mt-2 text-sm text-white/65">Across {activeLoans.length} active {activeLoans.length === 1 ? "loan" : "loans"}</p></div><span className="grid size-12 place-items-center rounded-2xl bg-white/10"><Wallet size={23} /></span></div>
        <div className="mt-7 border-t border-white/15 pt-5"><div className="flex justify-between text-xs text-white/70"><span>Total borrowed</span><span>{kes(borrowed)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#E3C655]" style={{ width: `${borrowed ? Math.max(12, Math.min(100, 100 - remaining / borrowed * 100)) : 0}%` }} /></div><div className="mt-2 flex justify-between text-[11px] text-white/60"><span>Repayment progress</span><span>{borrowed ? Math.round((1 - remaining / borrowed) * 100) : 0}%</span></div></div>
      </motion.section>
      <section className="rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-slate-500">Next payment</p><h2 className="mt-2 text-2xl font-extrabold text-forest">{nextPayment ? kes(nextPayment.amount) : kes(0)}</h2></div><span className="grid size-11 place-items-center rounded-2xl bg-[#F8F5E9] text-gold"><CalendarDays size={21} /></span></div><p className="mt-3 text-sm text-slate-500">{nextPayment ? `Due ${shortDate(nextPayment.dueDate)}` : "Your next due date will appear here."}</p><Link href="/repay" className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#EAF2ED] text-sm font-bold text-forest hover:bg-[#deebe2]">Pay now <ArrowRight size={16} /></Link></section>
    </div>
    {user?.kycStatus !== "VERIFIED" && <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#E9DFAF] bg-[#FBF8EC] p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><ShieldCheck size={20} className="mt-0.5 shrink-0 text-gold" /><div><p className="text-sm font-bold text-forest">Finish setting up your account</p><p className="mt-1 text-xs leading-5 text-slate-600">Complete identity checks before applying. Our team will review your details.</p></div></div><Link href="/profile" className="text-sm font-bold text-forest underline underline-offset-4">Complete KYC</Link></div>}
    <section className="mt-8"><div className="flex items-center justify-between"><h2 className="text-lg font-extrabold text-forest">Quick actions</h2><span className="text-xs font-medium text-slate-400">Made for you</span></div><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{ href: "/apply", label: "Apply for a loan", icon: CircleDollarSign }, { href: "/repay", label: "Make a repayment", icon: Wallet }, { href: "/statements", label: "Get a statement", icon: FileText }, { href: "/profile", label: "Check my profile", icon: BadgeCheck }].map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-forest/20 hover:shadow-sm"><span className="grid size-10 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><Icon size={20} /></span><span className="mt-4 block text-sm font-bold text-slate-800">{label}</span></Link>)}</div></section>
    <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-extrabold text-forest">Recent loan activity</h2><Link href="/loans" className="text-xs font-bold text-forest hover:underline">View all</Link></div>{loans.length ? <div className="mt-4 divide-y divide-slate-100">{loans.slice(0, 3).map((loan) => <div key={loan.id} className="flex items-center justify-between py-3"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-[#EAF2ED] text-forest"><Landmark size={18} /></span><div><p className="text-sm font-bold text-slate-800">{kes(Number(loan.principal))} loan</p><p className="mt-1 text-xs text-slate-500">{loan.status.replaceAll("_", " ").toLowerCase()}</p></div></div><Clock3 size={17} className="text-slate-400" /></div>)}</div> : <div className="py-9 text-center"><div className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-400"><Landmark size={21} /></div><p className="mt-3 text-sm font-bold text-slate-700">Your next step starts here</p><p className="mt-1 text-xs text-slate-500">Once you apply, you’ll see your loan progress in this space.</p><Link href="/apply" className="mt-4 inline-flex text-xs font-bold text-forest underline underline-offset-4">Explore loan options</Link></div>}</section>
  </DashboardShell>;
}
