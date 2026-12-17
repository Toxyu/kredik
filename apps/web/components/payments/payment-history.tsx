"use client";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, WalletCards } from "lucide-react";
import { api } from "@/lib/api";
import { kes, shortDate } from "@/lib/format";
interface Payment { id: string; type: string; status: string; amount: string; transactionId: string | null; createdAt: string }

export function PaymentHistory({ title = "Payments" }: { title?: string }) {
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadPayments = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await api<Payment[]>("/payments/mine");
      if (!Array.isArray(result)) throw new Error("The payment service returned an invalid response.");
      setPayments(result);
    } catch (reason) {
      setPayments(null);
      setError(reason instanceof Error ? reason.message : "Payment records could not be loaded.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadPayments(); }, [loadPayments]);
  return <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="font-extrabold text-forest">{title}</h2><span className="text-xs text-slate-400">Account records</span></div>
    {loading ? <div role="status" className="space-y-3 p-5"><div className="h-5 w-40 animate-pulse rounded bg-slate-100" /><div className="h-12 animate-pulse rounded bg-slate-100" /><div className="h-12 animate-pulse rounded bg-slate-100" /></div>
    : error ? <div role="alert" className="p-6"><p className="font-bold text-red-800">We couldn’t load your payment records</p><p className="mt-2 text-sm text-slate-600">{error}</p><button onClick={() => void loadPayments()} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white"><RefreshCw size={15} /> Retry</button></div>
    : payments?.length ? <div className="divide-y divide-slate-100">{payments.map((payment) => <div key={payment.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[1.1fr_1fr_1fr_auto] sm:items-center"><div><p className="text-sm font-bold text-slate-800">{payment.type.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-slate-500">{shortDate(payment.createdAt)}</p></div><p className="font-mono text-xs text-slate-500">{payment.transactionId || "Reference pending"}</p><span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${payment.status === "COMPLETED" ? "bg-green-50 text-green-700" : payment.status === "FAILED" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{payment.status}</span><p className="font-extrabold text-forest sm:text-right">{kes(Number(payment.amount))}</p></div>)}</div>
    : <div className="px-5 py-14 text-center"><span className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-400"><WalletCards size={21} /></span><h3 className="mt-3 font-extrabold text-forest">No payment records yet</h3><p className="mt-1 text-xs text-slate-500">Recorded account transactions will appear here.</p></div>}
  </section>;
}
