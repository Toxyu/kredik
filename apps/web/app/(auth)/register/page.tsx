"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signUp } from "@/lib/auth";
import { normalizeKenyanPhone } from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter(); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const form = new FormData(event.currentTarget); const phone = normalizeKenyanPhone(String(form.get("phone")));
    if (!phone) { setError("Enter a valid Kenyan mobile number."); return; }
    if (form.get("password") !== form.get("confirmPassword")) { setError("Those passwords don’t match."); return; }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/.test(String(form.get("password")))) {
      setError("Use at least 10 characters with upper-case, lower-case and numeric characters.");
      return;
    }
    if (!form.get("consent")) { setError("Please agree to the privacy notice to continue."); return; }
    setBusy(true);
    try {
      await signUp({
        firstName: String(form.get("firstName")),
        lastName: String(form.get("lastName")),
        email: String(form.get("email")),
        phone,
        password: String(form.get("password")),
        confirmPassword: String(form.get("confirmPassword")),
        consent: form.get("consent") === "on",
      });
      router.push("/verify-otp");
    }
    catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn’t create your account. Try again."); }
    finally { setBusy(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-mist p-5 sm:p-10"><section className="w-full max-w-xl rounded-3xl bg-white p-7 shadow-card sm:p-9"><Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-forest"><ArrowLeft size={15} /> Back to KREDIK</Link><div className="mt-6 flex items-center gap-3"><div className="grid size-11 place-items-center rounded-xl bg-forest text-white"><Landmark size={20} /></div><div><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Let’s get started</p><h1 className="text-2xl font-extrabold text-forest">Create your account</h1></div></div><p className="mt-3 text-sm leading-6 text-slate-500">A few details now will help us make your application simpler later.</p>
    <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold text-slate-700">First name<input name="firstName" required minLength={2} autoComplete="given-name" className="field-control" placeholder="Amina" /></label>
      <label className="text-sm font-semibold text-slate-700">Last name<input name="lastName" required minLength={2} autoComplete="family-name" className="field-control" placeholder="Otieno" /></label>
      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Email address<input name="email" type="email" required autoComplete="email" className="field-control" placeholder="amina@example.co.ke" /></label>
      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Mobile number<input name="phone" type="tel" required autoComplete="tel" className="field-control" placeholder="+254 712 345 678" /><span className="mt-1 block text-xs font-normal text-slate-400">Use the number linked to your M-Pesa account.</span></label>
      <label className="text-sm font-semibold text-slate-700">Password<input name="password" type="password" required minLength={10} autoComplete="new-password" className="field-control" placeholder="At least 10 characters" /></label>
      <label className="text-sm font-semibold text-slate-700">Confirm password<input name="confirmPassword" type="password" required minLength={10} autoComplete="new-password" className="field-control" placeholder="Enter it again" /></label>
      <label className="sm:col-span-2 flex cursor-pointer items-start gap-3 rounded-xl bg-mist p-3 text-xs leading-5 text-slate-600"><input name="consent" type="checkbox" className="mt-1 accent-forest" /><span><Check size={14} className="mr-1 inline text-forest" />I agree to KREDIK processing my information to assess and manage my application. I can request access or deletion of my personal data.</span></label>
      {error && <p role="alert" className="sm:col-span-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Button type="submit" disabled={busy} className="sm:col-span-2">{busy ? "Creating your account…" : "Create account"}</Button>
    </form><p className="mt-5 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-bold text-forest hover:underline">Log in</Link></p>
  </section></main>;
}
