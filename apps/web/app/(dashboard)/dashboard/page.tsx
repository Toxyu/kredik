import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Landmark } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { apiServer } from "@/lib/api-server";
import { ApiError } from "@/lib/api-error";
import { kes, shortDate } from "@/lib/format";

interface DashboardUser {
  firstName: string;
  creditScore: number;
}

interface DashboardLoan {
  status: string;
  schedule: Array<{
    dueDate: string;
    principalDue: string;
    interestDue: string;
    principalPaid: string;
    interestPaid: string;
  }>;
}

export default async function DashboardPage() {
  let profile: DashboardUser | null = null;
  let loans: DashboardLoan[] = [];
  let loadError = "";

  try {
    [profile, loans] = await Promise.all([
      apiServer<DashboardUser>("/users/me"),
      apiServer<DashboardLoan[]>("/loans/mine"),
    ]);
  } catch (reason) {
    if (reason instanceof ApiError && reason.status === 401) redirect("/login");
    loadError = reason instanceof Error ? reason.message : "Unable to load your account.";
  }

  const activeLoans = loans.filter((loan) => ["ACTIVE", "DISBURSED"].includes(loan.status));
  const outstanding = (loan: DashboardLoan) =>
    loan.schedule.reduce(
      (sum, line) =>
        sum +
        Number(line.principalDue) +
        Number(line.interestDue) -
        Number(line.principalPaid) -
        Number(line.interestPaid),
      0,
    );
  const outstandingBalance = activeLoans.reduce((sum, loan) => sum + outstanding(loan), 0);
  const nextPayment = activeLoans
    .flatMap((loan) => loan.schedule)
    .filter((line) => Number(line.principalDue) + Number(line.interestDue) > Number(line.principalPaid) + Number(line.interestPaid))
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))[0];

  return (
    <DashboardShell>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-slate-500">Account overview</p>
          <h1 className="mt-1 text-3xl font-extrabold text-forest">
            Habari, {profile?.firstName ?? "customer"}
          </h1>
        </div>
        <Link href="/apply" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-forest px-4 text-sm font-bold text-white">
          Apply for a loan
        </Link>
      </div>

      {loadError ? (
        <p role="alert" className="mt-7 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          Account data is unavailable: {loadError}
        </p>
      ) : (
        <>
          <div className="mt-7 grid gap-4 lg:grid-cols-3">
            <section className="rounded-[26px] bg-forest p-6 text-white lg:col-span-2">
              <p className="text-sm text-white/70">Outstanding balance</p>
              <p className="mt-2 text-4xl font-extrabold">{kes(outstandingBalance)}</p>
              <p className="mt-2 text-sm text-white/70">{activeLoans.length} active loan(s)</p>
            </section>
            <section className="rounded-[26px] border border-slate-200 bg-white p-6">
              <p className="text-sm text-slate-500">Credit score</p>
              <p className="mt-2 text-4xl font-extrabold text-forest">{profile?.creditScore ?? "—"}</p>
              <p className="mt-3 text-sm text-slate-500">
                Next due: {nextPayment ? `${kes(Number(nextPayment.principalDue) + Number(nextPayment.interestDue) - Number(nextPayment.principalPaid) - Number(nextPayment.interestPaid))} on ${shortDate(nextPayment.dueDate)}` : "No payment due"}
              </p>
            </section>
          </div>

          {!activeLoans.length && (
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <Landmark className="mx-auto text-forest" />
              <p className="mt-3 font-bold text-forest">You have no active loans</p>
              <Link href="/apply" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white">
                Explore loans <ArrowRight size={16} />
              </Link>
            </section>
          )}
        </>
      )}
    </DashboardShell>
  );
}
