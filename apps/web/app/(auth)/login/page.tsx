"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Landmark, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function getSafeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  const destination = new URL(value, window.location.origin);
  return destination.origin === window.location.origin
    ? `${destination.pathname}${destination.search}`
    : "/dashboard";
}

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "confirmation") {
      setError("We couldn’t confirm that email link. Request a new one and try again.");
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const data = new FormData(event.currentTarget);
    try {
      await signIn(String(data.get("email")), String(data.get("password")));
      const requestedNext = getSafeNextPath(new URLSearchParams(window.location.search).get("next"));
      const supabase = createSupabaseBrowserClient();
      const { data: auth } = await supabase.auth.getUser();
      let destination = requestedNext;
      if (auth.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", auth.user.id)
          .maybeSingle();
        const staff = profile?.role === "admin" || profile?.role === "loan_officer";
        if (staff && (requestedNext === "/dashboard" || !requestedNext.startsWith("/admin"))) {
          destination = "/admin/dashboard";
        }
        if (!staff && requestedNext.startsWith("/admin")) {
          destination = "/dashboard";
        }
      }
      router.replace(destination);
      router.refresh();
    }
    catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      setError(message.toLowerCase().includes("failed to fetch")
        ? "Unable to reach the account service. Please try again."
        : message || "We couldn’t sign you in. Please try again.");
    }
    finally { setBusy(false); }
  }
  return <main className="grid min-h-screen bg-mist lg:grid-cols-2">
    <section className="hidden flex-col justify-between bg-forest p-12 text-white lg:flex"><Link href="/" className="flex items-center gap-2 text-xl font-extrabold"><Landmark /> KREDIK<span className="text-gold">.</span></Link><div><p className="text-sm font-bold uppercase tracking-[.18em] text-[#E1C65F]">Your next chapter</p><h1 className="mt-4 max-w-lg text-5xl font-extrabold leading-tight">Money that meets you where you are.</h1><p className="mt-5 max-w-md leading-7 text-white/70">Sign in to pick up where you left off and see what’s next in your KREDIK journey.</p></div><p className="text-xs text-white/55">Your information is protected with secure access controls.</p></section>
    <section className="flex items-center justify-center p-5 sm:p-10"><div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-card sm:p-9">
      <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-forest"><ArrowLeft size={15} /> Back to KREDIK</Link><div className="mt-8 grid size-12 place-items-center rounded-2xl bg-[#EAF2ED] text-forest lg:hidden"><Landmark /></div><p className="mt-6 text-xs font-bold uppercase tracking-[.16em] text-gold">Welcome back</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-forest">Log in to your account</h2><p className="mt-2 text-sm text-slate-500">Good to have you back. Let’s get you moving.</p>
      <form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-sm font-semibold text-slate-700">Email address<input required type="email" name="email" autoComplete="email" className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-forest focus:ring-2 focus:ring-forest/10" placeholder="you@example.co.ke" /></label><label className="block text-sm font-semibold text-slate-700">Password<input required type="password" name="password" autoComplete="current-password" className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-forest focus:ring-2 focus:ring-forest/10" placeholder="Enter your password" /></label>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}{error === "Email not confirmed" && <> <Link href="/verify-otp" className="font-bold underline">Resend confirmation email</Link></>}</p>}
        <div className="text-right"><Link href="/forgot-password" className="text-xs font-bold text-forest hover:underline">Forgot password?</Link></div><Button type="submit" disabled={busy} className="w-full">{busy ? "Signing you in…" : "Log in securely"}</Button>
      </form><div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-slate-400"><ShieldCheck size={14} /> Your account is protected with secure sign-in</div><p className="mt-6 text-center text-sm text-slate-500">New to KREDIK? <Link href="/register" className="font-bold text-forest hover:underline">Create an account</Link></p>
    </div></section>
  </main>;
}
