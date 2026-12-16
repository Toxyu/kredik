"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.exchangeCodeForSession(window.location.href).then(({ error: exchangeError }) => {
      if (exchangeError) setError("This recovery link is invalid or has expired.");
      else setReady(true);
    }).catch(() => setError("We could not validate this recovery link."));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    const confirmation = String(form.get("confirmation"));
    if (password !== confirmation) { setError("Passwords do not match."); setBusy(false); return; }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/.test(password)) {
      setError("Use at least 10 characters with upper-case, lower-case and numeric characters.");
      setBusy(false);
      return;
    }
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setSuccess("Your password was updated. Redirecting to log in…");
      setTimeout(() => router.replace("/login"), 1200);
    } catch {
      setError("We could not update your password. Request a new recovery link.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-mist p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 shadow-card"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#EAF2ED] text-forest"><KeyRound /></span><h1 className="mt-5 text-2xl font-extrabold text-forest">Reset your password</h1>{ready ? <form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">New password<div className="relative mt-2"><input name="password" type={showPassword ? "text" : "password"} required minLength={10} autoComplete="new-password" className="field-control pr-12" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center text-slate-500">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label><label className="block text-sm font-semibold text-slate-700">Confirm new password<input name="confirmation" type={showPassword ? "text" : "password"} required minLength={10} autoComplete="new-password" className="field-control" /></label>{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{success && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{success}</p>}<Button type="submit" disabled={busy} className="w-full">{busy ? "Updating…" : "Update password"}</Button></form> : <p className="mt-4 text-sm text-slate-500">{error || "Validating recovery link…"}</p>}</section></main>;
}
