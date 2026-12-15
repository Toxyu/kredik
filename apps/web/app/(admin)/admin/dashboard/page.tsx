"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, CircleDollarSign, FileCheck2, Users } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";

interface QueueLoan { id: string; status: string }
export default function AdminDashboardPage() {
  const [queue, setQueue] = useState<QueueLoan[] | null>(null);
  useEffect(() => { api<QueueLoan[]>("/loans/admin/queue").then(setQueue).catch(() => setQueue([])); }, []);
  const cards = [
    { href: "/admin/loans", label: "Loan review queue", value: queue ? String(queue.filter((item) => item.status !== "APPROVED").length) : "—", icon: FileCheck2, note: "Applications to assess" },
    { href: "/admin/users", label: "KYC reviews", value: "Review", icon: BadgeCheck, note: "Identity verification" },
    { href: "/admin/payments", label: "Payment records", value: "Demo", icon: CircleDollarSign, note: "Simulated transactions only" },
    { href: "/admin/reports", label: "Portfolio report", value: "Preview", icon: Users, note: "Reporting tools" },
  ];
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Operations · Demo view</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Admin overview</h1><p className="mt-2 text-sm text-slate-500">Review applications and keep an eye on the KREDIK demo portfolio.</p><div className="mt-6 rounded-2xl border border-[#E9DFAF] bg-[#FBF8EC] p-4 text-xs leading-5 text-slate-600"><strong className="text-forest">Demo environment:</strong> totals below are not financial records; test transactions do not move funds.</div><div className="mt-5 grid gap-4 sm:grid-cols-2">{cards.map(({ href, label, value, icon: Icon, note }) => <Link key={href} href={href} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-card"><div className="flex items-start justify-between"><span className="grid size-11 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><Icon size={20} /></span><ArrowRight size={17} className="text-slate-400" /></div><p className="mt-5 text-sm font-semibold text-slate-500">{label}</p><p className="mt-1 text-2xl font-extrabold text-forest">{value}</p><p className="mt-1 text-xs text-slate-400">{note}</p></Link>)}</div><div className="mt-6 rounded-2xl bg-forest p-5 text-white"><h2 className="font-extrabold">Start your review</h2><p className="mt-1 text-sm text-white/70">Pending and approved applications are available for staff review and simulated disbursement.</p><Link href="/admin/loans" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-forest">Open loan queue <ArrowRight size={15} /></Link></div></DashboardShell>;
}
