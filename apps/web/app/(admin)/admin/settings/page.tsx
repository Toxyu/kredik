import { Settings2, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminSettingsPage() {
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Administration</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Settings</h1><p className="mt-2 text-sm text-slate-500">Product rates and access-control policy.</p><section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6"><Settings2 className="text-forest" /><h2 className="mt-4 font-extrabold text-forest">Loan products are seeded demo values</h2><p className="mt-2 text-sm leading-6 text-slate-500">Changing rates in a live lending system requires approved governance, a full audit trail and borrower disclosures. Product edits are not exposed in this demo.</p><div className="mt-5 flex gap-3 rounded-xl bg-mist p-4"><ShieldCheck className="shrink-0 text-forest" /><p className="text-xs leading-5 text-slate-600">Roles are checked by the API on protected endpoints. Hiding a screen in the frontend is not used as authorization.</p></div></section></DashboardShell>;
}
