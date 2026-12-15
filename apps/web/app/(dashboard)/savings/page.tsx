import { PiggyBank } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function SavingsPage() {
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Build a little at a time</p><h1 className="mt-2 text-3xl font-extrabold text-forest">KREDIK savings</h1><p className="mt-2 text-sm text-slate-500">A future home for your savings goals.</p><section className="mt-7 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#EAF2ED] text-forest"><PiggyBank size={24} /></span><h2 className="mt-4 font-extrabold text-forest">Savings wallet is coming soon</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Wallet deposits, withdrawals and interest accrual are not enabled in this demo. No real money is held here.</p></section></DashboardShell>;
}
