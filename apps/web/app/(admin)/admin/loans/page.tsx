"use client";

import { useEffect, useState } from "react";
import { Check, CircleDollarSign, RefreshCw, X } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";
import { kes } from "@/lib/format";

interface QueueItem { id: string; status: string; principal: string; tenureMonths: number; monthlyPayment: string; creditScore: number; purpose: string; product: { name: string }; user: { firstName: string; lastName: string; email: string; phone: string; kycStatus: string } }
export default function AdminLoansPage() {
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [message, setMessage] = useState("");
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  async function load() { setError(""); try { setItems(await api<QueueItem[]>("/loans/admin/queue")); } catch (reason) { setError(reason instanceof Error ? reason.message : "Staff access is required."); setItems([]); } }
  useEffect(() => { void load(); }, []);
  async function review(item: QueueItem, status: "APPROVED" | "REJECTED") {
    setWorking(item.id); setError(""); setMessage("");
    try { await api(`/loans/${item.id}/review`, { method: "POST", body: JSON.stringify({ status, officerNote: status === "APPROVED" ? "Reviewed in KREDIK demo." : "Please provide additional supporting documents." }) }); setMessage(`${item.user.firstName}’s application was ${status.toLowerCase()}.`); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update this application."); }
    finally { setWorking(""); }
  }
  async function disburse(item: QueueItem) {
    setWorking(item.id); setError(""); setMessage("");
    try { const result = await api<{ transactionId: string }>(`/loans/${item.id}/disburse`, { method: "POST", body: JSON.stringify({ idempotencyKey: `admin-demo-${item.id}` }) }); setMessage(`Simulated disbursement recorded: ${result.transactionId}. No funds moved.`); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to record demo disbursement."); }
    finally { setWorking(""); }
  }
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Operations</p><div className="mt-2 flex items-center justify-between"><div><h1 className="text-3xl font-extrabold text-forest">Loan review queue</h1><p className="mt-2 text-sm text-slate-500">Assess KYC, affordability and stated purpose before any decision.</p></div><button onClick={() => void load()} className="grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-forest" aria-label="Refresh applications"><RefreshCw size={17} /></button></div><div className="mt-5 rounded-xl bg-[#FBF8EC] p-4 text-xs leading-5 text-slate-600">Disbursement below is simulated only. This action records a demo transaction and changes loan status; it never sends money.</div>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}
    <div className="mt-5 space-y-4">{items === null ? <div className="h-28 animate-pulse rounded-2xl bg-slate-200" /> : items.length ? items.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-extrabold text-forest">{item.product.name}</h2><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${item.status === "APPROVED" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-800"}`}>{item.status.replaceAll("_", " ")}</span></div><p className="mt-2 text-sm font-semibold">{item.user.firstName} {item.user.lastName} · {kes(Number(item.principal))}</p><p className="mt-1 text-xs text-slate-500">{item.user.email} · {item.user.phone} · KYC {item.user.kycStatus}</p></div><div className="rounded-xl bg-mist px-3 py-2 text-right"><p className="text-[10px] text-slate-500">Credit score</p><p className="font-extrabold text-forest">{item.creditScore}/1000</p></div></div><div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3"><p><span className="text-slate-400">Monthly estimate:</span> <strong>{kes(Number(item.monthlyPayment))}</strong></p><p><span className="text-slate-400">Term:</span> <strong>{item.tenureMonths} months</strong></p><p><span className="text-slate-400">Purpose:</span> <strong>{item.purpose}</strong></p></div><div className="mt-4 flex flex-wrap gap-2">{item.status === "APPROVED" ? <button disabled={working === item.id} onClick={() => void disburse(item)} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-xs font-bold text-white disabled:opacity-50"><CircleDollarSign size={16} /> {working === item.id ? "Recording…" : "Simulate disbursement"}</button> : <><button disabled={working === item.id} onClick={() => void review(item, "APPROVED")} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-xs font-bold text-white disabled:opacity-50"><Check size={16} /> Approve</button><button disabled={working === item.id} onClick={() => void review(item, "REJECTED")} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 disabled:opacity-50"><X size={16} /> Decline</button></>}</div></article>) : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><h2 className="font-extrabold text-forest">No applications waiting</h2><p className="mt-2 text-sm text-slate-500">New applications will be listed here for staff review.</p></div>}</div>
  </DashboardShell>;
}
