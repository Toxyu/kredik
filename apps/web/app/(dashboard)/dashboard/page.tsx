import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Landmark } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const [{ data: profile }, { data: loans }, { data: nextPayments }] = await Promise.all([
    supabase.from("profiles").select("full_name,credit_score,kyc_status").eq("id", auth.user.id).single(),
    supabase.from("loans").select("id,status,amount_cents,outstanding_cents").eq("user_id", auth.user.id).in("status", ["ACTIVE", "DISBURSED"]),
    supabase.from("repayment_schedules").select("due_date,total_due_cents").eq("status", "PENDING").order("due_date").limit(1),
  ]);

  const outstandingCents = (loans ?? []).reduce((sum, loan) => sum + loan.outstanding_cents, 0);
  const nextPayment = nextPayments?.[0];
  const kes = (cents: number) => new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(cents / 100);

  return (
    <DashboardShell>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-slate-500">Account overview</p>
          <h1 className="mt-1 text-3xl font-extrabold text-forest">
            Habari, {profile?.full_name?.split(" ")[0] ?? "customer"}
          </h1>
        </div>
        <Link href="/apply" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-forest px-4 text-sm font-bold text-white">
          Apply for a loan
        </Link>
      </div>

      <div className="mt-7 grid gap-4 lg:grid-cols-3">
        <section className="rounded-[26px] bg-forest p-6 text-white lg:col-span-2">
          <p className="text-sm text-white/70">Outstanding balance</p>
          <p className="mt-2 text-4xl font-extrabold">{kes(outstandingCents)}</p>
          <p className="mt-2 text-sm text-white/70">{loans?.length ?? 0} active loan(s)</p>
        </section>
        <section className="rounded-[26px] border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Credit score</p>
          <p className="mt-2 text-4xl font-extrabold text-forest">{profile?.credit_score ?? 600}</p>
          <p className="mt-3 text-sm text-slate-500">Next due: {nextPayment ? kes(nextPayment.total_due_cents) : "No payment due"}</p>
        </section>
      </div>

      {!loans?.length && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Landmark className="mx-auto text-forest" />
          <p className="mt-3 font-bold text-forest">You have no active loans</p>
          <Link href="/apply" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white">
            Explore loans <ArrowRight size={16} />
          </Link>
        </section>
      )}
    </DashboardShell>
  );
}
