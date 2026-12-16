"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    const email = String(new FormData(event.currentTarget).get("email"));
    try {
      const result = await api<{ message: string }>("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
      setSuccess(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not process this request.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="flex min-h-screen items-center justify-center bg-mist p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 shadow-card"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#EAF2ED] text-forest"><KeyRound /></span><h1 className="mt-5 text-2xl font-extrabold text-forest">Password recovery</h1><p className="mt-3 text-sm leading-6 text-slate-500">Enter your email. We’ll send a secure recovery link if the account exists.</p><form onSubmit={submit} className="mt-6 space-y-4" aria-label="Password recovery"><label className="block text-sm font-semibold text-slate-700">Email address<input name="email" type="email" required autoComplete="email" className="field-control" placeholder="you@example.co.ke" /></label>{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{success && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{success}</p>}<Button type="submit" disabled={busy} className="w-full">{busy ? "Sending…" : "Send recovery link"}</Button></form><Link href="/login" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-forest"><ArrowLeft size={15} /> Return to log in</Link></section></main>;
}
