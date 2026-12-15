"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";

interface KycUser { id: string; firstName: string; lastName: string; email: string; kycStatus: string }
export default function AdminUsersPage() {
  const [users, setUsers] = useState<KycUser[] | null>(null); const [error, setError] = useState(""); const [message, setMessage] = useState("");
  async function load() { try { setUsers(await api<KycUser[]>("/users/admin/kyc")); } catch (reason) { setError(reason instanceof Error ? reason.message : "Staff access is required."); setUsers([]); } }
  useEffect(() => { void load(); }, []);
  async function review(user: KycUser, status: "VERIFIED" | "REJECTED") {
    setError(""); setMessage("");
    try { await api(`/kyc/${user.id}/review`, { method: "POST", body: JSON.stringify({ status }) }); setMessage(`${user.firstName} ${user.lastName} marked ${status.toLowerCase()}.`); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update KYC status."); }
  }
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Operations</p><h1 className="mt-2 text-3xl font-extrabold text-forest">KYC reviews</h1><p className="mt-2 text-sm text-slate-500">Review identity checks before lending decisions.</p>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}<section className="mt-6 space-y-3">{users === null ? <div className="h-28 animate-pulse rounded-2xl bg-slate-200" /> : users.length ? users.map((user) => <div key={user.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:flex-row sm:items-center"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><BadgeCheck size={19} /></span><div><h2 className="text-sm font-extrabold text-forest">{user.firstName} {user.lastName}</h2><p className="mt-1 text-xs text-slate-500">{user.email} · {user.kycStatus}</p></div></div><div className="flex gap-2"><button onClick={() => void review(user, "VERIFIED")} className="min-h-10 rounded-xl bg-forest px-4 text-xs font-bold text-white"><ShieldCheck size={14} className="mr-1 inline" /> Verify</button><button onClick={() => void review(user, "REJECTED")} className="min-h-10 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600">Reject</button></div></div>) : <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center"><p className="font-extrabold text-forest">No KYC requests in queue</p><p className="mt-2 text-xs text-slate-500">Submitted identity checks will appear here.</p></div>}</section></DashboardShell>;
}
