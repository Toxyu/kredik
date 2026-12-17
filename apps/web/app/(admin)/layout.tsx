"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AccountProvider } from "@/components/layout/account-context";
import { api } from "@/lib/api";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    api<{ role: string }>("/users/me")
      .then((user) => {
        if (!active) return;
        if (!["LOAN_OFFICER", "ADMIN", "SUPER_ADMIN"].includes(user.role)) router.replace("/dashboard");
        else setReady(true);
      })
      .catch(() => { if (active) router.replace("/login"); });
    return () => { active = false; };
  }, [router]);
  if (!ready) return <main className="grid min-h-screen place-items-center bg-mist"><p className="text-sm font-semibold text-slate-500">Checking staff authorization…</p></main>;
  return <AccountProvider>{children}</AccountProvider>;
}
