"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.exchangeCodeForSession(window.location.href).then(({ error: exchangeError }) => {
      if (exchangeError) setError("This confirmation or recovery link is invalid or has expired.");
      else {
        supabase.auth.getSession().then(({ data }) => {
          if (data.session) router.replace("/dashboard");
        });
      }
    }).catch(() => setError("We could not complete account verification."));
  }, [router]);
  return <main className="grid min-h-screen place-items-center bg-mist p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-card"><h1 className="text-2xl font-extrabold text-forest">Verifying your account</h1>{error ? <p role="alert" className="mt-4 text-sm text-red-700">{error}</p> : <p className="mt-3 text-sm text-slate-500">Please wait…</p>}</section></main>;
}
