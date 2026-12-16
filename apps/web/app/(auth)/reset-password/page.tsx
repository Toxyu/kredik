"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updatePassword } from "@/lib/auth";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirmPassword"))) {
      setError("Those passwords don’t match.");
      return;
    }

    setBusy(true);
    try {
      await updatePassword(password);
      router.replace("/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update your password.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-mist p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 shadow-card"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#EAF2ED] text-forest"><KeyRound /></span><h1 className="mt-5 text-center text-2xl font-extrabold text-forest">Choose a new password</h1><p className="mt-3 text-center text-sm leading-6 text-slate-500">Use at least 12 characters with uppercase, lowercase, a number, and a symbol.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">New password<input name="password" type="password" autoComplete="new-password" minLength={12} required className="field-control" /></label><label className="block text-sm font-semibold text-slate-700">Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required className="field-control" /></label>{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<Button type="submit" disabled={busy} className="w-full">{busy ? "Updating…" : "Update password"}</Button></form><Link href="/login" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={15} /> Return to log in</Link></section></main>;
}
