"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Landmark } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";
import { kes, shortDate } from "@/lib/format";

interface Loan { id: string; status: string; principal: string; monthlyPayment: string; createdAt: string; product: { name: string }; schedule: Array<{ dueDate: string; principalDue: string; interestDue: string; principalPaid: string; interestPaid: string }> }
const statusClass: Record<string, string> = { ACTIVE: "bg-green-50 text-green-700", PENDING: "bg-amber-50 text-amber-700", APPROVED: "bg-blue-50 text-blue-700", REJECTED: "bg-red-50 text-red-700", COMPLETED: "bg-slate-100 text-slate-600" };

export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<Loan[]>("/loans/mine").then(setLoans).catch((reason) => { setError(reason instanceof Error ? reason.message : "Unable to load your loans."); setLoans([]); }); }, []);
  return <DashboardShell><div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Your credit journey</p><h1 className="mt-2 text-3xl font-extrabold text-forest">My loans</h1><p className="mt-2 text-sm text-slate-500">Applications and repayments, all in one place.</p></div><Link href="/apply" className="hidden min-h-11 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white sm:inline-flex">Apply <ArrowUpRight size={16} /></Link></div>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="mt-7 space-y-4">{loans === null ? <div className="h-28 animate-pulse rounded-2xl bg-slate-200" /> : loans.length ? loans.map((loan) => <article key={loan.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><Landmark size={20} /></span><div><h2 className="font-extrabold text-forest">{loan.product.name}</h2><p className="mt-1 text-xs text-slate-500">Applied {shortDate(loan.createdAt)} · {kes(Number(loan.principal))}</p></div></div><span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${statusClass[loan.status] ?? "bg-slate-100 text-slate-600"}`}>{loan.status.replaceAll("_", " ")}</span></div>{loan.status === "ACTIVE" && <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3"><div><p className="text-xs text-slate-500">Monthly repayment</p><p className="mt-1 font-bold">{kes(Number(loan.monthlyPayment))}</p></div><div><p className="text-xs text-slate-500">Remaining scheduled</p><p className="mt-1 font-bold">{kes(loan.schedule.reduce((sum, line) => sum + Number(line.principalDue) + Number(line.interestDue) - Number(line.principalPaid) - Number(line.interestPaid), 0))}</p></div><Link href="/repay" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#EAF2ED] text-sm font-bold text-forest hover:bg-[#deebe2]">Make repayment</Link></div>}</article>) : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><div className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-400"><Landmark size={21} /></div><h2 className="mt-4 font-extrabold text-forest">No applications just yet</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">When you apply, you’ll be able to follow its progress and repayment schedule here.</p><Link href="/apply" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-forest px-5 text-sm font-bold text-white">Explore loan options</Link></div>}</div>
  </DashboardShell>;
}
