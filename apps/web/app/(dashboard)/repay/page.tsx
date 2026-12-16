"use client";

import Link from "next/link";
import { AlertTriangle, WalletCards } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function RepayPage() {
  return (
    <DashboardShell>
      <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Repayment status</p>
      <h1 className="mt-2 text-3xl font-extrabold text-forest">Make a repayment</h1>
      <section className="mt-7 rounded-2xl border border-[#E9DFAF] bg-[#FBF8EC] p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-gold"><AlertTriangle size={22} /></span>
          <div>
            <h2 className="text-lg font-extrabold text-forest">Real payments are NOT READY</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              M-Pesa initiation, callback verification, reconciliation and refund handling are not configured.
              This page cannot accept or simulate a payment.
            </p>
            <Link href="/loans" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white">
              <WalletCards size={16} /> View your loans
            </Link>
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
