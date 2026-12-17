"use client";
import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Landmark, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase-client";

export default function LoginPage() {
  const router = useRouter();
  const submitting = useRef(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    const values = new FormData(event.currentTarget);
    try {
      const { error: authError } = await createClient().auth.signInWithPassword({
        email: String(values.get("email")).trim().toLowerCase(),
        password: String(values.get("password")),
      });
      if (authError) throw authError;
      router.replace("/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We couldn’t sign you in. Please try again.");
    } finally { submitting.current = false; setBusy(false); }
  }

  return <main className="grid min-h-screen min-h-[100svh] bg-mist lg:grid-cols-2">
    <section className="hidden flex-col justify-between bg-forest p-12 text-white lg:flex">
      <Link href="/" className="flex items-center gap-2 text-xl font-extrabold"><Landmark /> KREDIK<span className="text-gold">.</span></Link>
      <div><p className="text-sm font-bold uppercase tracking-[.18em] text-[#E1C65F]">Your next chapter</p><h1 className="mt-4 max-w-lg text-5xl font-extrabold leading-tight">Money that meets you where you are.</h1><p className="mt-5 max-w-md leading-7 text-white/70">Sign in to pick up where you left off and see what’s next in your KREDIK journey.</p></div>
      <p className="text-xs text-white/55">Your information is protected with secure access controls.</p>
    </section>
    <section className="flex min-h-[100svh] items-start justify-center overflow-y-auto p-4 pt-6 sm:items-center sm:p-8">
      <div className="my-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-card sm:p-9">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-forest"><ArrowLeft size={15} /> Back to KREDIK</Link>
        <div className="mt-6 grid size-12 place-items-center rounded-2xl bg-[#EAF2ED] text-forest lg:hidden"><Landmark /></div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[.16em] text-gold">Welcome back</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-forest">Log in to your account</h2><p className="mt-2 text-sm text-slate-500">Good to have you back. Let’s get you moving.</p>
        <form onSubmit={submit} autoComplete="on" className="mt-7 space-y-4" aria-label="Login">
          <label className="block text-sm font-semibold text-slate-700">Email address<input required type="email" name="email" autoComplete="email" autoCapitalize="none" spellCheck={false} inputMode="email" className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-forest focus:ring-2 focus:ring-forest/10" placeholder="you@example.co.ke" /></label>
          <label className="block text-sm font-semibold text-slate-700">Password<div className="relative mt-2"><input required type={showPassword ? "text" : "password"} name="password" autoComplete="current-password" className="h-12 w-full rounded-xl border border-slate-200 px-4 pr-12 outline-none focus:border-forest focus:ring-2 focus:ring-forest/10" placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center text-slate-500">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <div className="text-right"><Link href="/forgot-password" className="text-xs font-bold text-forest hover:underline">Forgot password?</Link></div>
          <Button type="submit" disabled={busy} className="w-full">{busy ? "Signing you in…" : "Log in securely"}</Button>
        </form>
        <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-slate-400"><ShieldCheck size={14} /> Your account is protected with secure sign-in</div>
        <p className="mt-6 text-center text-sm text-slate-500">New to KREDIK? <Link href="/register" className="font-bold text-forest hover:underline">Create an account</Link></p>
      </div>
    </section>
  </main>;
}
