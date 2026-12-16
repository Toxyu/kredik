"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    api<{ role: string; accountStatus?: string }>("/users/me")
      .then((user) => {
        if (user.accountStatus && user.accountStatus !== "ACTIVE") throw new Error("unavailable");
        setReady(true);
      })
      .catch(() => router.replace("/login"));
  }, [router]);
  if (!ready) return <main className="grid min-h-screen place-items-center bg-mist"><p className="text-sm font-semibold text-slate-500">Checking your secure session…</p></main>;
  return children;
}
