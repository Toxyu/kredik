"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, RefreshCw, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";

interface Profile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  kycStatus: string;
  createdAt: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setProfile(await api<Profile>("/users/me"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your profile could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadProfile(); }, [loadProfile]);

  return <DashboardShell>
    <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Account & identity</p>
    <h1 className="mt-2 text-3xl font-extrabold text-forest">My profile</h1>
    <p className="mt-2 text-sm text-slate-500">Review the contact details associated with your account.</p>
    {loading ? <div role="status" className="mt-6 space-y-3 rounded-2xl bg-white p-6"><div className="h-5 w-40 animate-pulse rounded bg-slate-200" /><div className="h-4 w-64 animate-pulse rounded bg-slate-200" /><div className="h-4 w-48 animate-pulse rounded bg-slate-200" /></div>
    : error ? <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-white p-6"><p className="font-bold text-red-800">We couldn’t load your profile</p><p className="mt-2 text-sm text-slate-600">{error}</p><button onClick={() => void loadProfile()} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white"><RefreshCw size={15} /> Try again</button></div>
    : profile ? <>
      <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><BadgeCheck size={20} /></span><div><h2 className="font-extrabold text-forest">{profile.firstName} {profile.lastName}</h2><p className="mt-1 text-xs text-slate-500">Personal account</p></div></div>
        <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <div><dt className="text-xs text-slate-500">Name</dt><dd className="mt-1 break-words text-sm font-semibold text-slate-800">{profile.firstName} {profile.lastName}</dd></div>
          <div><dt className="text-xs text-slate-500">Email</dt><dd className="mt-1 break-all text-sm font-semibold text-slate-800">{profile.email}</dd></div>
          <div><dt className="text-xs text-slate-500">Mobile</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{profile.phone || "Not provided"}</dd></div>
          <div><dt className="text-xs text-slate-500">Member since</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{shortDate(profile.createdAt)}</dd></div>
        </dl>
      </section>
      <section className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3"><ShieldCheck size={21} className="mt-0.5 shrink-0 text-forest" /><div className="min-w-0"><h2 className="font-extrabold text-forest">Identity verification</h2><p className="mt-1 text-xs leading-5 text-slate-500">Your verification status is managed through KREDIK’s secure review process. We will request identity documents only through an approved secure channel.</p><span className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${profile.kycStatus === "VERIFIED" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"}`}>{profile.kycStatus.replaceAll("_", " ")}</span></div></div>
      </section>
    </> : null}
  </DashboardShell>;
}
