import Link from "next/link";
import { ArrowRight, CircleDollarSign } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminPaymentsPage() {
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Operations</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Payments</h1><p className="mt-2 text-sm text-slate-500">Transaction tracking for demonstration only.</p><section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6"><span className="grid size-11 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><CircleDollarSign /></span><h2 className="mt-4 font-extrabold text-forest">No live payment reconciliation</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">The M-Pesa Daraja connection and transaction reconciliation tools are not configured. Mock disbursements and repayments can be viewed in each borrower’s statement.</p><Link href="/admin/loans" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-forest">Go to loan queue <ArrowRight size={16} /></Link></section></DashboardShell>;
}
