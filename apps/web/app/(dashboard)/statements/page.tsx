"use client";

import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";
import { kes, shortDate } from "@/lib/format";

interface Payment { id: string; type: string; status: string; amount: string; transactionId: string | null; createdAt: string }
export default function StatementsPage() {
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<Payment[]>("/payments/mine").then(setPayments).catch((reason) => { setError(reason instanceof Error ? reason.message : "Unable to load your transactions."); setPayments([]); }); }, []);
  function downloadCsv() {
    if (!payments) return;
    const rows = [["Date", "Type", "Reference", "Status", "Amount (KES)"], ...payments.map((item) => [shortDate(item.createdAt), item.type, item.transactionId ?? "", item.status, item.amount])];
    const blob = new Blob([rows.map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "kredik-transactions.csv"; anchor.click(); URL.revokeObjectURL(url);
  }
  return <DashboardShell><div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Your records</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Statements</h1><p className="mt-2 text-sm text-slate-500">Download a CSV record of your transactions.</p></div><button disabled={!payments?.length} onClick={downloadCsv} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-forest disabled:opacity-40"><Download size={15} /> Export CSV</button></div>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<section className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="hidden grid-cols-5 border-b border-slate-100 px-5 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:grid"><span>Date</span><span>Type</span><span>Reference</span><span>Status</span><span className="text-right">Amount</span></div>{payments === null ? <div className="h-24 animate-pulse bg-slate-100" /> : payments.length ? payments.map((payment) => <div key={payment.id} className="grid gap-1 border-b border-slate-100 px-5 py-4 text-sm last:border-0 sm:grid-cols-5 sm:items-center"><span className="text-xs text-slate-500">{shortDate(payment.createdAt)}</span><span className="font-semibold text-slate-700">{payment.type.replaceAll("_", " ")}</span><span className="font-mono text-xs text-slate-500">{payment.transactionId ?? "—"}</span><span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${payment.status === "COMPLETED" ? "bg-green-50 text-green-700" : payment.status === "FAILED" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{payment.status}</span><span className="font-extrabold text-forest sm:text-right">{kes(Number(payment.amount))}</span></div>) : <div className="px-5 py-14 text-center"><FileText className="mx-auto text-slate-300" /><h2 className="mt-3 font-extrabold text-forest">No transactions yet</h2><p className="mt-1 text-xs text-slate-500">Your completed repayments and disbursements will appear here.</p></div>}</section></DashboardShell>;
}
