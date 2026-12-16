"use client";

import { FormEvent, useEffect, useState } from "react";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { isKenyanNationalId, isKenyanPhone, isKraPin } from "@/lib/validation";

interface Profile { firstName: string; lastName: string; email: string; phone: string; kycStatus: string; creditScore: number }
interface KycSubmission { kycStatus: string }
export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null); const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { api<Profile>("/users/me").then(setProfile).catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load your profile.")).finally(() => setLoaded(true)); }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const nationalId = String(form.get("nationalId")).trim(); const kraPin = String(form.get("kraPin")).trim().toUpperCase(); const phone = String(form.get("phone")).replaceAll(" ", "");
    if (!isKenyanNationalId(nationalId)) { setError("Enter your 8-digit Kenyan National ID."); return; }
    if (!isKraPin(kraPin)) { setError("Enter your KRA PIN in the format A123456789B."); return; }
    if (!isKenyanPhone(phone)) { setError("Enter a Kenyan mobile number in +254XXXXXXXXX format."); return; }
    if (!form.get("consent")) { setError("Consent is needed before we can review your information."); return; }
    setBusy(true);
    try { const result = await api<KycSubmission>("/kyc/submit", { method: "POST", body: JSON.stringify({ nationalId, kraPin, phone, selfieReference: String(form.get("selfieReference")), nationalIdPhotoReference: String(form.get("idPhotoReference")), dataConsent: true, monthlyIncome: Number(form.get("monthlyIncome")) || undefined }) }); setMessage("Your information was submitted and is awaiting authorized review. This does not complete identity verification."); setProfile((current) => current ? { ...current, kycStatus: result.kycStatus } : current); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn’t submit your KYC details."); }
    finally { setBusy(false); }
  }
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Account & identity</p><h1 className="mt-2 text-3xl font-extrabold text-forest">My profile</h1><p className="mt-2 text-sm text-slate-500">Your personal details stay private and protected.</p>{!loaded && <div className="mt-6 h-28 animate-pulse rounded-2xl bg-slate-200" aria-label="Loading profile" />}{loaded && !profile && error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{profile && <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#EAF2ED] text-forest"><BadgeCheck size={20} /></span><div><h2 className="font-extrabold text-forest">{`${profile.firstName} ${profile.lastName}`}</h2><p className="mt-1 text-xs text-slate-500">{profile.email} {profile.phone && `· ${profile.phone}`}</p></div></div><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-sm font-semibold text-slate-600">Identity verification</span><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${profile.kycStatus === "VERIFIED" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"}`}>{profile.kycStatus}</span></div></div>}
    {loaded && profile?.kycStatus !== "VERIFIED" && profile && <section className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="flex gap-3"><ShieldCheck size={21} className="mt-0.5 shrink-0 text-forest" /><div><h2 className="font-extrabold text-forest">Verify your identity</h2><p className="mt-1 text-xs leading-5 text-slate-500">For this demo, identity details are encrypted before storage. Document image upload and human verification are not connected. Do not enter real identity details in this demo.</p></div></div><form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Kenyan National ID<input name="nationalId" inputMode="numeric" maxLength={8} required className="field-control" placeholder="8 digits" /></label><label className="text-xs font-semibold text-slate-600">KRA PIN<input name="kraPin" required className="field-control uppercase" placeholder="A123456789B" /></label><label className="text-xs font-semibold text-slate-600">M-Pesa mobile<input name="phone" required defaultValue={profile.phone} className="field-control" placeholder="+254 712 345 678" /></label><label className="text-xs font-semibold text-slate-600">Monthly income (KES)<input name="monthlyIncome" type="number" min="0" className="field-control" placeholder="Optional" /></label><label className="text-xs font-semibold text-slate-600">Selfie reference (demo)<input name="selfieReference" required className="field-control" placeholder="DEMO-SELFIE-001" /></label><label className="text-xs font-semibold text-slate-600">ID photo reference (demo)<input name="idPhotoReference" required className="field-control" placeholder="DEMO-ID-001" /></label><label className="sm:col-span-2 flex items-start gap-3 rounded-xl bg-mist p-3 text-xs leading-5 text-slate-600"><input name="consent" type="checkbox" className="mt-1 accent-forest" /><span>I consent to KREDIK processing my information to assess this application and acknowledge the privacy notice.</span></label>{error && <p role="alert" className="sm:col-span-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<Button type="submit" disabled={busy} className="sm:col-span-2">{busy ? "Sending for review…" : "Submit identity details"}</Button></form></section>}
    {message && <p role="status" className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}
    <p className="mt-5 text-xs text-slate-400">Need to request deletion of your details? Contact help@kredik.co.ke. Deletion workflow requires staff review in this demo.</p>
  </DashboardShell>;
}
