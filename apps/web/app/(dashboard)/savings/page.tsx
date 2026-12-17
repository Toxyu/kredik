"use client";
import { useCallback, useEffect, useState } from "react";
import { PiggyBank, RefreshCw } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";
import { kes, shortDate } from "@/lib/format";
interface Transaction { id: string; type: string; status: string; amount: string; createdAt: string }

export default function SavingsPage() {
  const [items, setItems] = useState<Transaction[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadSavingsActivity = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await api<Transaction[]>("/payments/mine");
      if (!Array.isArray(result)) throw new Error("The account service returned an invalid response.");
      setItems(result.filter((item) => ["SAVINGS_DEPOSIT", "SAVINGS_WITHDRAWAL"].includes(item.type)));
    } catch (reason) {
      setItems(null);
      setError(reason instanceof Error ? reason.message : "Savings activity could not be loaded.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadSavingsActivity(); }, [loadSavingsActivity]);
  return <DashboardShell>
    <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Account records</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Savings</h1><p className="mt-2 text-sm text-slate-500">Savings activity recorded against your account.</p>
    <section className="mt-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><PiggyBank size={20} /></span><div><h2 className="font-extrabold text-forest">Savings activity</h2><p className="mt-1 text-xs text-slate-500">Only recorded transactions are shown. No estimated balance is displayed.</p></div></div>
      {loading ? <div role="status" className="mt-5 h-16 animate-pulse rounded-xl bg-slate-100" />
      : error ? <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4"><p className="text-sm text-red-800">{error}</p><button onClick={() => void loadSavingsActivity()} className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-forest"><RefreshCw size={14} /> Retry</button></div>
      : items?.length ? <div className="mt-5 divide-y divide-slate-100">{items.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-bold text-slate-800">{item.type.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-slate-500">{shortDate(item.createdAt)} · {item.status}</p></div><p className="font-extrabold text-forest">{kes(Number(item.amount))}</p></div>)}</div>
      : <div className="mt-5 rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center"><p className="text-sm font-bold text-forest">No savings transactions recorded</p><p className="mt-1 text-xs text-slate-500">There is no savings activity associated with this account.</p></div>}
    </section>
  </DashboardShell>;
}
