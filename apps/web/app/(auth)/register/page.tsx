"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { ArrowLeft, Check, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signUp } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [strength, setStrength] = useState(0);

  function updateStrength(value: string) {
    setStrength([
      value.length >= 12,
      /[A-Z]/.test(value),
      /[a-z]/.test(value),
      /\d/.test(value),
      /[^A-Za-z0-9]/.test(value),
    ].filter(Boolean).length);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const form = new FormData(event.currentTarget);
    const phone = String(form.get("phone")).replace(/[\s()-]/g, "");
    const registerSchema = z.object({
      fullName: z.string().trim().min(4, "Enter your full name."),
      email: z.string().trim().email("Enter a valid email address."),
      phone: z.string().regex(/^\+254[17]\d{8}$/, "Enter a Kenyan number in +254XXXXXXXXX format."),
      password: z.string().min(12, "Password must be at least 12 characters.")
        .regex(/[A-Z]/, "Include at least one uppercase letter.")
        .regex(/[a-z]/, "Include at least one lowercase letter.")
        .regex(/\d/, "Include at least one number.")
        .regex(/[^A-Za-z0-9]/, "Include at least one symbol."),
      confirmPassword: z.string(),
      consent: z.literal("on"),
    }).refine((value) => value.password === value.confirmPassword, {
      message: "Those passwords don’t match.",
      path: ["confirmPassword"],
    });
    const parsed = registerSchema.safeParse({
      fullName: String(form.get("fullName")),
      email: String(form.get("email")),
      phone,
      password: String(form.get("password")),
      confirmPassword: String(form.get("confirmPassword")),
      consent: form.get("consent") ? "on" : undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your details.");
      return;
    }
    setBusy(true);
    try {
      const data = await signUp({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        password: parsed.data.password,
        consent: true,
      });
      router.push(data.session ? "/dashboard" : "/verify-otp");
    }
    catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      setError(message.toLowerCase().includes("failed to fetch")
        ? "Unable to reach the account service. Please try again."
        : message || "We couldn’t create your account. Try again.");
    }
    finally { setBusy(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-mist p-5 sm:p-10"><section className="w-full max-w-xl rounded-3xl bg-white p-7 shadow-card sm:p-9"><Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-forest"><ArrowLeft size={15} /> Back to KREDIK</Link><div className="mt-6 flex items-center gap-3"><div className="grid size-11 place-items-center rounded-xl bg-forest text-white"><Landmark size={20} /></div><div><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Let’s get started</p><h1 className="text-2xl font-extrabold text-forest">Create your account</h1></div></div><p className="mt-3 text-sm leading-6 text-slate-500">A few details now will help us make your application simpler later.</p>
    <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Full name<input name="fullName" required minLength={4} autoComplete="name" className="field-control" placeholder="Amina Otieno" /></label>
      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Email address<input name="email" type="email" required autoComplete="email" className="field-control" placeholder="amina@example.co.ke" /></label>
      <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Mobile number<input name="phone" type="tel" required autoComplete="tel" className="field-control" placeholder="+254 712 345 678" /><span className="mt-1 block text-xs font-normal text-slate-400">Use the number linked to your M-Pesa account.</span></label>
      <label className="text-sm font-semibold text-slate-700">Password
        <span className="mt-2 flex items-center rounded-xl border border-slate-200 focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/10">
          <input name="password" type={showPassword ? "text" : "password"} required minLength={12} autoComplete="new-password" onChange={(event) => updateStrength(event.target.value)} className="min-h-12 min-w-0 flex-1 rounded-l-xl px-4 outline-none" placeholder="12+ characters, mixed types" />
          <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)} className="grid size-12 place-items-center text-slate-500">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </span>
      </label>
      <label className="text-sm font-semibold text-slate-700">Confirm password<input name="confirmPassword" type={showPassword ? "text" : "password"} required minLength={12} autoComplete="new-password" className="field-control" placeholder="Enter it again" /></label>
      <div className="sm:col-span-2" aria-label="Password strength"><div className="grid grid-cols-5 gap-1">{[1, 2, 3, 4, 5].map((level) => <span key={level} className={`h-1.5 rounded-full ${strength >= level ? "bg-gold" : "bg-slate-200"}`} />)}</div></div>
      <label className="sm:col-span-2 flex cursor-pointer items-start gap-3 rounded-xl bg-mist p-3 text-xs leading-5 text-slate-600"><input name="consent" type="checkbox" required className="mt-1 accent-forest" /><span><Check size={14} className="mr-1 inline text-forest" />I agree to the <Link href="/terms" className="font-bold text-forest underline">Terms</Link> and KREDIK processing my information to assess and manage my application.</span></label>
      {error && <p role="alert" className="sm:col-span-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Button type="submit" disabled={busy} className="sm:col-span-2">{busy ? "Creating your account…" : "Create account"}</Button>
    </form><p className="mt-5 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-bold text-forest hover:underline">Log in</Link></p>
  </section></main>;
}
