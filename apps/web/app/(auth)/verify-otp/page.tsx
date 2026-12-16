"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resendSignupEmail } from "@/lib/auth";

export default function VerifyOtpPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setEmail(window.sessionStorage.getItem("kredik_pending_signup_email") ?? "");
  }, []);

  async function resend() {
    if (!email) {
      setError("Start registration again to request a confirmation email.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      await resendSignupEmail(email);
      setMessage("If the account can receive a confirmation email, a new link is on its way.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to resend the confirmation email.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-mist p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-card"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#EAF2ED] text-forest"><Mail /></span><h1 className="mt-5 text-2xl font-extrabold text-forest">Confirm your email</h1><p className="mt-3 text-sm leading-6 text-slate-500">{email ? <>Follow the confirmation link sent to <strong>{email}</strong> to activate your account.</> : "Follow the confirmation link in your email to activate your account."}</p>{error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}<Button type="button" disabled={busy || !email} onClick={() => void resend()} className="mt-6 w-full">{busy ? "Sending…" : "Resend confirmation email"}</Button><Link href="/login" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={15} /> Back to sign in</Link></section></main>;
}
