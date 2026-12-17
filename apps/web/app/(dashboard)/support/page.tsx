import { MessageCircle, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
export default function SupportPage() {
  return <DashboardShell>
    <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Account assistance</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Help & support</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">For assistance with your account, use the verified contact channel included in your official KREDIK account communications.</p>
    <section className="mt-7 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8"><div className="flex items-start gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#EAF2ED] text-forest"><MessageCircle size={22} /></span><div><h2 className="text-lg font-extrabold text-forest">Need help with your account?</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">KREDIK will verify your identity before making changes to personal information or discussing account-specific financial records. Never share your password, one-time passcode or full payment credentials with anyone.</p></div></div></section>
    <div className="mt-5 rounded-2xl bg-forest p-5 text-white"><div className="flex gap-3"><ShieldCheck className="shrink-0 text-[#E1C65F]" /><div><h2 className="font-bold">Privacy & data requests</h2><p className="mt-1 text-xs leading-5 text-white/70">Requests to access or correct personal information are handled through KREDIK’s verified support process.</p></div></div></div>
  </DashboardShell>;
}
