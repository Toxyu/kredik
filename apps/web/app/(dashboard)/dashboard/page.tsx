"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, CircleDollarSign, Clock3, FileText, Landmark, ShieldCheck, Wallet } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAccount } from "@/components/layout/account-context";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { kes, shortDate } from "@/lib/format";

type SupabaseLoanRow = {
  id: string; status: string; amount_cents: number; monthly_payment_cents: number;
  outstanding_cents: number; created_at?: string;
  repayment_schedules: Array<{ due_date: string; total_due_cents: number; paid_cents: number }> | null;
};
interface DashboardLoan {
  id: string; status: string; principal: number; monthlyPayment: number; outstanding: number;
  schedule: Array<{ dueDate: string; amount: number }>;
}
export default function DashboardPage() {
  const { profile, profileLoading, profileError, refreshProfile } = useAccount();
  const [loans, setLoans] = useState<DashboardLoan[] | null>(null);
  const [loansLoading, setLoansLoading] = useState(true);
  const [loansError, setLoansError] = useState("");
  const loadLoans = useCallback(async () => {
    setLoansLoading(true); setLoansError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error("[KREDIK][loans] Supabase auth.getUser failed", authError);
        throw authError;
      }
      if (!authData.user) throw new Error("No authenticated user was found for the loan query.");
      const { data, error } = await supabase
        .from("loans")
        .select("id,status,amount_cents,monthly_payment_cents,outstanding_cents,repayment_schedules(due_date,total_due_cents,paid_cents)")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });
      if (error) {
        console.error("[KREDIK][loans] Supabase owned-loans query failed", {
          code: error.code, message: error.message, details: error.details, hint: error.hint,
          userId: authData.user.id,
        });
        throw new Error(`Loans query failed (${error.code}): ${error.message}`);
      }
      setLoans((data ?? []).map((loan: SupabaseLoanRow) => ({
        id: loan.id,
        status: loan.status,
        principal: Number(loan.amount_cents) / 100,
        monthlyPayment: Number(loan.monthly_payment_cents) / 100,
        outstanding: Number(loan.outstanding_cents) / 100,
        schedule: (loan.repayment_schedules ?? []).map((line) => ({
          dueDate: line.due_date,
          amount: Math.max(0, Number(line.total_due_cents) - Number(line.paid_cents)) / 100,
        })),
      })));
    } catch (reason) {
      setLoans(null);
      setLoansError(reason instanceof Error ? reason.message : "Your loan records could not be loaded.");
    } finally { setLoansLoading(false); }
  }, []);
  useEffect(() => { void loadLoans(); }, [loadLoans]);
  const activeLoans = (loans ?? []).filter((loan) => ["ACTIVE", "DISBURSED"].includes(loan.status));
  const borrowed = activeLoans.reduce((sum, loan) => sum + Number(loan.principal), 0);
  const remaining = activeLoans.reduce((sum, loan) => sum + loan.outstanding, 0);
  const nextPayment = activeLoans.flatMap((loan) => loan.schedule).filter((item) => item.amount > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const greeting = profile ? `Welcome back, ${profile.firstName}` : profileLoading ? "Loading your account…" : "Account overview";
  const nairobiDate = new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" });

  return <DashboardShell>
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-slate-500">{nairobiDate}</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-forest">{greeting}</h1></div><Link href="/apply" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white hover:bg-[#082e23]">Explore a loan <ArrowUpRight size={17} /></Link></div>
    {(profileError || loansError) && <div role="alert" className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold">Some account information is temporarily unavailable.</p><p className="mt-1 text-xs leading-5">{[profileError, loansError].filter(Boolean).join(" ")}</p></div><div className="flex shrink-0 gap-3"><button type="button" onClick={() => void refreshProfile()} disabled={profileLoading} className="text-xs font-bold underline disabled:opacity-50">Retry profile</button><button type="button" onClick={() => void loadLoans()} disabled={loansLoading} className="text-xs font-bold underline disabled:opacity-50">Retry loans</button></div></div>}
    <div className="mt-7 grid min-w-0 gap-4 lg:grid-cols-[1.4fr_.9fr]">
      <section className="min-w-0 overflow-hidden rounded-[26px] bg-gradient-to-br from-forest to-[#176249] p-6 text-white shadow-card sm:p-8"><div className="flex min-w-0 items-start justify-between gap-4"><div className="min-w-0"><p className="text-sm font-semibold text-white/70">Your outstanding balance</p><p className="mt-3 break-words text-4xl font-extrabold tracking-tight">{loans === null ? "—" : kes(remaining)}</p><p className="mt-2 text-sm text-white/65">Across {loans === null ? "—" : activeLoans.length} active {activeLoans.length === 1 ? "loan" : "loans"}</p></div><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10"><Wallet size={23} /></span></div><div className="mt-7 border-t border-white/15 pt-5"><div className="flex flex-wrap justify-between gap-2 text-xs text-white/70"><span>Total borrowed</span><span>{loans === null ? "—" : kes(borrowed)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#E3C655]" style={{ width: `${borrowed ? Math.max(12, Math.min(100, 100 - remaining / borrowed * 100)) : 0}%` }} /></div><div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-white/60"><span>Repayment progress</span><span>{loans === null ? "—" : borrowed ? Math.round((1 - remaining / borrowed) * 100) : 0}%</span></div></div></section>
      <section className="min-w-0 rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-sm"><div className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="text-sm font-semibold text-slate-500">Next payment</p><h2 className="mt-2 break-words text-2xl font-extrabold text-forest">{loans === null ? "—" : nextPayment ? kes(nextPayment.amount) : kes(0)}</h2></div><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#F8F5E9] text-gold"><CalendarDays size={21} /></span></div><p className="mt-3 text-sm text-slate-500">{nextPayment ? `Due ${shortDate(nextPayment.dueDate)}` : loans === null ? "Payment information is unavailable." : "No upcoming payment is scheduled."}</p><Link href="/payments" className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#EAF2ED] text-sm font-bold text-forest hover:bg-[#deebe2]">View payments <ArrowRight size={16} /></Link></section>
    </div>
    {profile && profile.kycStatus !== "VERIFIED" && <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#E9DFAF] bg-[#FBF8EC] p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 gap-3"><ShieldCheck size={20} className="mt-0.5 shrink-0 text-gold" /><div className="min-w-0"><p className="text-sm font-bold text-forest">Identity verification</p><p className="mt-1 text-xs leading-5 text-slate-600">Your verification status: {profile.kycStatus}. Review your registered details on the profile page.</p></div></div><Link href="/profile" className="shrink-0 text-sm font-bold text-forest underline underline-offset-4">View profile</Link></div>}
    <section className="mt-8"><div className="flex items-center justify-between"><h2 className="text-lg font-extrabold text-forest">Quick actions</h2><span className="text-xs font-medium text-slate-400">Account services</span></div><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{ href: "/apply", label: "Apply for a loan", icon: CircleDollarSign }, { href: "/payments", label: "View payments", icon: Wallet }, { href: "/statements", label: "Get a statement", icon: FileText }, { href: "/profile", label: "Check my profile", icon: BadgeCheck }].map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-forest/20 hover:shadow-sm"><span className="grid size-10 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><Icon size={20} /></span><span className="mt-4 block break-words text-sm font-bold text-slate-800">{label}</span></Link>)}</div></section>
    <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-extrabold text-forest">Recent loan activity</h2><Link href="/loans" className="text-xs font-bold text-forest hover:underline">View all</Link></div>
      {loansLoading ? <div role="status" className="mt-4 h-20 animate-pulse rounded-xl bg-slate-100" /> : loans === null ? <p className="mt-4 text-sm text-slate-500">Loan activity is unavailable. Use Retry loans above.</p> : loans.length ? <div className="mt-4 divide-y divide-slate-100">{loans.slice(0, 3).map((loan) => <div key={loan.id} className="flex items-center justify-between py-3"><div><p className="text-sm font-bold text-slate-800">{kes(loan.principal)} loan</p><p className="mt-1 text-xs text-slate-500">{loan.status.replaceAll("_", " ").toLowerCase()}</p></div><Clock3 size={17} className="text-slate-400" /></div>)}</div> : <div className="py-9 text-center"><div className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-400"><Landmark size={21} /></div><p className="mt-3 text-sm font-bold text-slate-700">No loan activity yet</p><p className="mt-1 text-xs text-slate-500">Your applications will appear here when recorded.</p><Link href="/apply" className="mt-4 inline-flex text-xs font-bold text-forest underline underline-offset-4">Explore loan options</Link></div>}
    </section>
  </DashboardShell>;
}
