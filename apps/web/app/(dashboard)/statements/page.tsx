"use client";
import { useCallback, useEffect, useState } from "react";
import { Download, FileText, RefreshCw } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";
import { kes, shortDate } from "@/lib/format";
interface Payment { id: string; type: string; status: string; amount: string; transactionId: string | null; createdAt: string }

export default function StatementsPage() {
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadPayments = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await api<Payment[]>("/payments/mine");
      if (!Array.isArray(result)) throw new Error("The statement service returned an invalid response.");
      setPayments(result);
    } catch (reason) {
      setPayments(null);
      setError(reason instanceof Error ? reason.message : "Your statement could not be loaded.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadPayments(); }, [loadPayments]);
  function downloadCsv() {
    if (!payments) return;
    const rows = [["Date", "Type", "Reference", "Status", "Amount (KES)"], ...payments.map((item) => [shortDate(item.createdAt), item.type, item.transactionId ?? "", item.status, item.amount])];
    const blob = new Blob([rows.map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "kredik-transactions.csv"; anchor.click(); URL.revokeObjectURL(url);
  }
  return <DashboardShell>
    <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Your records</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Statements</h1><p className="mt-2 text-sm text-slate-500">Download a record of transactions linked to your account.</p></div><button disabled={!payments?.length} onClick={downloadCsv} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-forest disabled:opacity-40"><Download size={15} /> Export CSV</button></div>
    <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      {loading ? <div role="status" className="space-y-3 p-5"><div className="h-5 w-40 animate-pulse rounded bg-slate-100" /><div className="h-12 animate-pulse rounded bg-slate-100" /></div>
      : error ? <div role="alert" className="p-6"><p className="font-bold text-red-800">We couldn’t load your statement</p><p className="mt-2 text-sm text-slate-600">{error}</p><button onClick={() => void loadPayments()} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white"><RefreshCw size={15} /> Retry</button></div>
      : payments?.length ? <><div className="hidden grid-cols-5 border-b border-slate-100 px-5 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:grid"><span>Date</span><span>Type</span><span>Reference</span><span>Status</span><span className="text-right">Amount</span></div>{payments.map((payment) => <div key={payment.id} className="grid gap-1 border-b border-slate-100 px-5 py-4 text-sm last:border-0 sm:grid-cols-5 sm:items-center"><span className="text-xs text-slate-500">{shortDate(payment.createdAt)}</span><span className="font-semibold text-slate-700">{payment.type.replaceAll("_", " ")}</span><span className="font-mono text-xs text-slate-500">{payment.transactionId ?? "—"}</span><span className="w-fit rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{payment.status}</span><span className="font-extrabold text-forest sm:text-right">{kes(Number(payment.amount))}</span></div>)}</>
      : <div className="px-5 py-14 text-center"><FileText className="mx-auto text-slate-300" /><h2 className="mt-3 font-extrabold text-forest">No transactions yet</h2><p className="mt-1 text-xs text-slate-500">Your recorded transactions will appear here.</p></div>}
    </section>
  </DashboardShell>;
}
