"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { normalizeKenyanPhone } from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setSuccess("");

    const form = new FormData(event.currentTarget);
    const firstName = String(form.get("firstName")).trim();
    const lastName = String(form.get("lastName")).trim();
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const confirmPassword = String(form.get("confirmPassword"));
    const phone = normalizeKenyanPhone(String(form.get("phone")));

    if (!firstName || !lastName) { setError("First and last name are required."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("Enter a valid email address."); return; }
    if (!phone || !/^\+254[17]\d{8}$/.test(phone)) {
      setError("Enter valid Kenyan number like +2547XXXXXXXX");
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/.test(password)) { setError("Use at least 10 characters with an uppercase letter, lowercase letter and a number."); return; }
    if (password !== confirmPassword) { setError("Those passwords don’t match."); return; }
    if (!form.get("consent")) { setError("Please agree to the privacy notice to continue."); return; }

    setBusy(true);
    try {
      const result = await api<{ confirmationRequired: boolean; message?: string; user?: { id: string; email: string; role: string } }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ firstName, lastName, email, phone, password, confirmPassword, consent: true }),
      });
      if (result.confirmationRequired) {
        setSuccess(result.message || "Your account has been created. Check your email to verify it, then log in.");
      } else {
        setSuccess("Your KREDIK account has been created. You can now log in securely.");
      }
      window.setTimeout(() => router.replace("/login"), 2500);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      if (/already exists|already registered|unique constraint/i.test(message)) {
        setError("An account with this email or mobile number already exists. Try logging in or use different details.");
      } else if (/password/i.test(message) && /10|uppercase|lowercase|number|character/i.test(message)) {
        setError("Use at least 10 characters with an uppercase letter, lowercase letter and a number.");
      } else if (/valid Kenyan|mobile number/i.test(message)) {
        setError("Enter a valid Kenyan mobile number, for example +254 712 345 678.");
      } else if (/privacy|consent/i.test(message)) {
        setError("Please accept the privacy notice to continue.");
      } else if (/could not reach|taking longer|connection|network|fetch/i.test(message)) {
        setError("We couldn’t reach the secure account service. Check your connection and try again.");
      } else {
        setError(message || "We couldn’t create your account. Please try again.");
      }
    }
    finally { setBusy(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-mist p-5 sm:p-10"><section className="w-full max-w-xl rounded-3xl bg-white p-7 shadow-card sm:p-9"><Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-forest"><ArrowLeft size={15} /> Back to KREDIK</Link><div className="mt-6 flex items-center gap-3"><div className="grid size-11 place-items-center rounded-xl bg-forest text-white"><Landmark size={20} /></div><div><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Let’s get started</p><h1 className="text-2xl font-extrabold text-forest">Create your account</h1></div></div><p className="mt-3 text-sm leading-6 text-slate-500">A few details now will help us make your application simpler later.</p>
    <form ref={formRef} onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold text-slate-700">First name<input name="firstName" required minLength={2} autoComplete="given-name" className="field-control"  /></label>
      <label className="text-sm font-semibold text-slate-700">Last name<input name="lastName" required minLength={2} autoComplete="family-name" className="field-control"  /></label>
      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Email address<input name="email" type="email" required autoComplete="email" className="field-control"  /></label>
      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Mobile number<input name="phone" type="tel" required autoComplete="tel" className="field-control" placeholder="+254 712 345 678" /><span className="mt-1 block text-xs font-normal text-slate-400">Use the number linked to your M-Pesa account.</span></label>
      <label className="text-sm font-semibold text-slate-700">Password<input name="password" type="password" required minLength={10} autoComplete="new-password" className="field-control" placeholder="10+ chars, upper/lowercase and number" /></label>
      <label className="text-sm font-semibold text-slate-700">Confirm password<input name="confirmPassword" type="password" required minLength={10} autoComplete="new-password" className="field-control" placeholder="Enter it again" /></label>
      <label className="sm:col-span-2 flex cursor-pointer items-start gap-3 rounded-xl bg-mist p-3 text-xs leading-5 text-slate-600"><input name="consent" type="checkbox" className="mt-1 accent-forest" /><span><Check size={14} className="mr-1 inline text-forest" />I agree to KREDIK processing my information to assess and manage my application. I can request access or deletion of my personal data.</span></label>
      {error && <div role="alert" className="sm:col-span-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}{error.startsWith("We couldn’t reach the secure account service") && <>{" "}<button type="button" className="font-bold underline" onClick={() => formRef.current?.requestSubmit()}>Retry</button></>}</div>}
      {success && <p role="status" className="sm:col-span-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">{success}</p>}
      <Button type="submit" disabled={busy || Boolean(success)} className="sm:col-span-2">{busy ? "Creating..." : "Create account"}</Button>
    </form><p className="mt-5 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-bold text-forest hover:underline">Log in</Link></p>
  </section></main>;
}
