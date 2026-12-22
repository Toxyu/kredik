"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Landmark, RefreshCw } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";
import { kes, shortDate } from "@/lib/format";

type ApiLoan = {
  id: string;
  status: string;
  principal: string | number;
  monthlyPayment: string | number;
  createdAt: string;
  product?: { name?: string } | null;
  schedule?: Array<{
    dueDate: string;
    principalDue: string | number;
    interestDue: string | number;
    principalPaid: string | number;
    interestPaid: string | number;
  }> | null;
};
interface Loan {
  id: string; status: string; name: string; principal: number; monthlyPayment: number; outstanding: number; createdAt: string;
  schedule: Array<{ dueDate: string; amount: number }>;
}
const statusClass: Record<string, string> = {
  ACTIVE: "bg-green-50 text-green-700", DISBURSED: "bg-green-50 text-green-700",
  PENDING: "bg-amber-50 text-amber-700", APPROVED: "bg-blue-50 text-blue-700",
  REJECTED: "bg-red-50 text-red-700", COMPLETED: "bg-slate-100 text-slate-600",
};
export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadLoans = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await api<ApiLoan[]>("/loans/mine");
      if (!Array.isArray(data)) throw new Error("The loan service returned an invalid response.");
      setLoans(data.map((loan) => {
        const schedule = (loan.schedule ?? []).map((line) => ({
          dueDate: line.dueDate,
          amount: Math.max(0,
            Number(line.principalDue) - Number(line.principalPaid) +
            Number(line.interestDue) - Number(line.interestPaid),
          ),
        }));
        const scheduledBalance = schedule.reduce((total, line) => total + line.amount, 0);
        return {
          id: loan.id,
          status: loan.status,
          name: loan.product?.name || "Loan application",
          principal: Number(loan.principal),
          monthlyPayment: Number(loan.monthlyPayment),
          outstanding: schedule.length ? scheduledBalance : Number(loan.principal),
          createdAt: loan.createdAt,
          schedule,
        };
      }));
    } catch (reason) {
      setLoans(null);
      setError(reason instanceof Error ? reason.message : "Your loan records could not be loaded.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadLoans(); }, [loadLoans]);
  return <DashboardShell>
    <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Your credit journey</p><h1 className="mt-2 text-3xl font-extrabold text-forest">My loans</h1><p className="mt-2 text-sm text-slate-500">Applications and repayments, all in one place.</p></div><Link href="/apply" className="hidden min-h-11 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white sm:inline-flex">Apply <ArrowUpRight size={16} /></Link></div>
    <div className="mt-7 space-y-4">
      {loading ? <div role="status" aria-label="Loading loans" className="space-y-3"><div className="h-28 animate-pulse rounded-2xl bg-slate-200" /><div className="h-5 w-36 animate-pulse rounded bg-slate-200" /></div>
      : error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6"><p className="font-bold text-red-800">We couldn’t load your loans</p><p className="mt-2 text-sm text-slate-600">{error}</p><button onClick={() => void loadLoans()} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white"><RefreshCw size={15} /> Try again</button></div>
      : loans?.length ? loans.map((loan) => {
        const nextDue = loan.schedule.filter((line) => line.amount > 0 && new Date(line.dueDate).getTime() >= Date.now()).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
        return <article key={loan.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div className="flex min-w-0 items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><Landmark size={20} /></span><div className="min-w-0"><h2 className="truncate font-extrabold text-forest">{loan.name}</h2><p className="mt-1 text-xs text-slate-500">Applied {shortDate(loan.createdAt)} · {kes(loan.principal)}</p></div></div><span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${statusClass[loan.status] ?? "bg-slate-100 text-slate-600"}`}>{loan.status.replaceAll("_", " ")}</span></div><div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3"><div><p className="text-xs text-slate-500">Outstanding balance</p><p className="mt-1 font-bold">{kes(Math.max(0, loan.outstanding))}</p></div><div><p className="text-xs text-slate-500">Monthly repayment</p><p className="mt-1 font-bold">{kes(loan.monthlyPayment)}</p></div><div><p className="text-xs text-slate-500">Next due date</p><p className="mt-1 font-bold">{nextDue ? shortDate(nextDue.dueDate) : "Not scheduled"}</p></div></div></article>;
      }) : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><div className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-400"><Landmark size={21} /></div><h2 className="mt-4 font-extrabold text-forest">You have no loans yet</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">When a loan application is recorded, its status and repayment details will appear here.</p><Link href="/apply" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-forest px-5 text-sm font-bold text-white">Explore a loan</Link></div>}
    </div>
  </DashboardShell>;
}
