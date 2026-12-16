"use client";

import { FormEvent, useEffect, useState } from "react";
import { CheckCircle2, Smartphone, WalletCards } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { kes } from "@/lib/format";

interface RepayableLoan { id: string; principal: string; status: string; product: { name: string }; schedule: Array<{ principalDue: string; interestDue: string; principalPaid: string; interestPaid: string }> }
export default function RepayPage() {
  const [loans, setLoans] = useState<RepayableLoan[]>([]);
  const [loanId, setLoanId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<RepayableLoan[]>("/loans/mine").then((items) => { const open = items.filter((loan) => ["ACTIVE", "DISBURSED"].includes(loan.status)); setLoans(open); setLoanId(open[0]?.id ?? ""); }).catch((reason) => { setLoadError(reason instanceof Error ? reason.message : "Unable to load your loans."); setLoans([]); }); }, []);
  const selected = loans.find((loan) => loan.id === loanId);
  const balance = selected?.schedule.reduce((sum, line) => sum + Number(line.principalDue) + Number(line.interestDue) - Number(line.principalPaid) - Number(line.interestPaid), 0) ?? 0;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ transactionId: string }>("/loans/" + loanId + "/repay", {
        method: "POST",
        body: JSON.stringify({ amount: Number(form.get("amount")), mpesaCode: form.get("mpesaCode") || undefined, idempotencyKey: crypto.randomUUID() }),
      });
      setMessage(`Payment recorded. Reference: ${result.transactionId}. This is a demo transaction; no funds moved.`);
      const refreshed = await api<RepayableLoan[]>("/loans/mine");
      setLoans(refreshed.filter((loan) => ["ACTIVE", "DISBURSED"].includes(loan.status)));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn’t record that payment."); }
    finally { setBusy(false); }
  }
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Keep your plans on track</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Make a repayment</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Choose an open loan and confirm a demo M-Pesa payment. This experience does not move real funds.</p>{loadError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{loadError}</p>}
    <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_.85fr]"><section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><Smartphone size={20} /></span><div><h2 className="font-extrabold text-forest">M-Pesa payment (simulated)</h2><p className="mt-1 text-xs text-slate-500">No STK prompt will be sent in this demo.</p></div></div>
      {loans.length ? <form onSubmit={submit} className="mt-5 space-y-4"><label className="block text-sm font-semibold text-slate-700">Select loan<select value={loanId} onChange={(event) => setLoanId(event.target.value)} className="field-control">{loans.map((loan) => <option key={loan.id} value={loan.id}>{loan.product.name} · {kes(Number(loan.principal))}</option>)}</select></label><div className="rounded-xl bg-mist p-4"><p className="text-xs text-slate-500">Outstanding scheduled balance</p><p className="mt-1 text-2xl font-extrabold text-forest">{kes(balance)}</p></div><label className="block text-sm font-semibold text-slate-700">Payment amount (KES)<input name="amount" type="number" min="1" max={balance} required className="field-control" placeholder="e.g. 5,000" /></label><label className="block text-sm font-semibold text-slate-700">M-Pesa receipt (optional)<input name="mpesaCode" className="field-control uppercase" placeholder="e.g. QWE123ABC" /><span className="mt-1 block text-xs font-normal text-slate-400">For demo only. A receipt code is not verified against Safaricom.</span></label>{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="flex gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-800"><CheckCircle2 size={18} className="shrink-0" />{message}</p>}<Button type="submit" disabled={busy || balance <= 0} className="w-full">{busy ? "Recording payment…" : "Confirm demo payment"}</Button></form> : <div className="mt-7 rounded-xl bg-mist p-6 text-center"><WalletCards className="mx-auto text-slate-400" /><p className="mt-3 font-bold text-forest">No open repayments</p><p className="mt-1 text-xs text-slate-500">Your active loan repayments will appear here.</p></div>}
    </section><aside className="rounded-2xl bg-forest p-6 text-white"><h2 className="font-extrabold">How repayments work</h2><ul className="mt-4 space-y-4 text-sm leading-6 text-white/75"><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-[#E1C65F]">1</span>Choose the loan you want to pay.</li><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-[#E1C65F]">2</span>Enter an amount up to your scheduled outstanding balance.</li><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-[#E1C65F]">3</span>Your demo receipt appears in payment history.</li></ul><p className="mt-6 border-t border-white/15 pt-4 text-xs leading-5 text-white/55">Real M-Pesa payments require approved Daraja credentials and verified callback signatures. Don’t use this demo for actual payments.</p></aside></div>
  </DashboardShell>;
}
