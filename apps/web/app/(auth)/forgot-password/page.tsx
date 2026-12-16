"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestPasswordReset } from "@/lib/auth";

export default function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await requestPasswordReset(String(form.get("email")));
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to request a password reset.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-mist p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-card"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#EAF2ED] text-forest"><KeyRound /></span><h1 className="mt-5 text-2xl font-extrabold text-forest">Password recovery</h1>{sent ? <p role="status" className="mt-3 text-sm leading-6 text-slate-500">If an account matches that email, password reset instructions will arrive shortly.</p> : <><p className="mt-3 text-sm leading-6 text-slate-500">Enter your account email and we’ll send a secure reset link.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-left text-sm font-semibold text-slate-700">Email address<input name="email" type="email" autoComplete="email" required className="field-control" /></label>{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<Button type="submit" disabled={busy} className="w-full">{busy ? "Sending…" : "Send reset link"}</Button></form></>}<Link href="/login" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-forest"><ArrowLeft size={15} /> Return to log in</Link></section></main>;
}
