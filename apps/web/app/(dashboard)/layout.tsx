"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { AccountProvider } from "@/components/layout/account-context";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const redirecting = useRef(false);
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let active = true;
    const redirectToLogin = () => {
      if (!active || redirecting.current) return;
      redirecting.current = true;
      setReady(false);
      router.replace("/login");
    };
    // INITIAL_SESSION is the only initial restore signal; no competing getSession race.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "INITIAL_SESSION") {
        if (session) { redirecting.current = false; setReady(true); }
        else redirectToLogin();
        return;
      }
      if (event === "SIGNED_OUT" || (!session && event === "TOKEN_REFRESHED")) { redirectToLogin(); return; }
      if (session && ["SIGNED_IN", "TOKEN_REFRESHED", "USER_UPDATED"].includes(event)) {
        redirecting.current = false;
        setReady(true);
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [router]);
  if (!ready) return <main className="grid min-h-[100svh] place-items-center bg-mist"><p className="text-sm font-semibold text-slate-500">Checking your secure session…</p></main>;
  return <AccountProvider>{children}</AccountProvider>;
}
