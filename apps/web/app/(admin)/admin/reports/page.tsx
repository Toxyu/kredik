import { BarChart3, Download } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminReportsPage() {
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Portfolio</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Reports</h1><p className="mt-2 text-sm text-slate-500">Portfolio reporting is not enabled for this demo.</p><section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-7"><BarChart3 size={24} className="text-forest" /><h2 className="mt-4 font-extrabold text-forest">Financial reporting requires real ledger data</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Collection rates, NPL ratios and regulatory reports are intentionally not calculated from simulated transactions. CSV statements are available to borrowers in their account.</p><button disabled className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-400"><Download size={15} /> Export report unavailable</button></section></DashboardShell>;
}
