"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Bell, CircleHelp, FileText, Home, Landmark, LogOut, PiggyBank, Search, UserRound, WalletCards } from "lucide-react";
import { signOut } from "@/lib/auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const links = [
  { href: "/dashboard", label: "Overview", icon: Home },
  { href: "/loans", label: "My loans", icon: Landmark },
  { href: "/apply", label: "Apply for a loan", icon: ArrowUpRight },
  { href: "/repay", label: "Make a repayment", icon: WalletCards },
  { href: "/savings", label: "Savings", icon: PiggyBank },
  { href: "/statements", label: "Statements", icon: FileText },
  { href: "/profile", label: "My profile", icon: UserRound },
  { href: "/support", label: "Help & support", icon: CircleHelp },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [offline, setOffline] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();
    const online = () => setOffline(false);
    const offlineEvent = () => setOffline(true);
    async function loadAccount() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) {
          window.location.replace("/login");
          return;
        }
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .single();
        if (profileError) throw profileError;
        if (!active) return;
        setIsAdmin(profile.role === "admin");
        setOffline(!navigator.onLine);
        window.addEventListener("online", online);
        window.addEventListener("offline", offlineEvent);
        setReady(true);
      } catch {
        if (!active) return;
        setLoadError("We couldn’t verify your account. Check your connection and try again.");
        setReady(true);
      }
    }
    void loadAccount();
    return () => {
      active = false;
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offlineEvent);
    };
  }, [pathname]);

  async function logout() {
    setLogoutError("");
    try {
      await signOut();
      window.location.replace("/");
    } catch {
      setLogoutError("We couldn’t securely sign you out. Please try again.");
    }
  }
  if (!ready) return <main className="min-h-screen bg-mist" aria-label="Loading your account" />;
  if (loadError) {
    return <main className="flex min-h-screen items-center justify-center bg-mist p-5"><section className="w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-card"><p role="alert" className="text-sm text-red-700">{loadError}</p><button type="button" onClick={() => window.location.reload()} className="mt-5 min-h-11 rounded-xl bg-forest px-5 text-sm font-bold text-white">Retry</button></section></main>;
  }

  return (
    <div className="min-h-screen bg-mist text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[258px] flex-col border-r border-slate-200/80 bg-white px-5 py-6 lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <span className="grid size-10 place-items-center rounded-xl bg-forest text-white"><Landmark size={21} /></span>
          <span className="text-xl font-extrabold text-forest">KREDIK<span className="text-gold">.</span></span>
        </Link>
        <p className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Your account</p>
        <nav className="flex-1 space-y-1">
          {[...links, ...(isAdmin ? [{ href: "/admin/dashboard", label: "Operations", icon: Landmark }] : [])].map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return <Link key={href} href={href} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${active ? "bg-forest text-white shadow-sm" : "text-slate-600 hover:bg-forest/5 hover:text-forest"}`}><Icon size={18} />{label}</Link>;
          })}
        </nav>
        <div className="rounded-2xl bg-[#F8F5E9] p-4">
          <p className="text-sm font-bold text-forest">Need a hand?</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">Our Nairobi team is here to help.</p>
          <Link href="/support" className="mt-3 inline-block text-xs font-bold text-forest underline underline-offset-4">Contact support</Link>
        </div>
        <button onClick={logout} className="mt-5 flex min-h-11 items-center gap-3 px-3 text-sm font-semibold text-slate-500 hover:text-forest"><LogOut size={18} /> Sign out</button>
      </aside>
      <div className="lg:pl-[258px]">
        <header className="sticky top-0 z-10 flex h-[68px] items-center justify-between border-b border-slate-200/70 bg-white/90 px-5 backdrop-blur sm:px-8">
          <span className="text-xs font-semibold text-slate-500 lg:hidden">KREDIK <span className="text-gold">•</span> MFI</span>
          <label className="hidden min-h-10 max-w-xs flex-1 items-center gap-2 rounded-full bg-mist px-4 text-slate-400 sm:flex lg:ml-4"><Search size={16} /><input aria-label="Search" placeholder="Search your account" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" onKeyDown={(event) => { if (event.key === "Enter") window.location.href = "/loans"; }} /></label>
          <p className="hidden text-sm font-medium text-slate-500 lg:ml-4 lg:block">Your money, moving forward.</p>
          <div className="relative ml-auto flex items-center gap-2">
            <Link href="/support" aria-label="Notifications and help" className="relative grid size-10 place-items-center rounded-full text-slate-500 hover:bg-mist"><Bell size={18} /><span className="absolute right-2 top-2 size-2 rounded-full bg-gold" /></Link>
            <button type="button" aria-label="Open account menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="grid size-9 place-items-center rounded-full bg-[#E4EFE9] text-sm font-bold text-forest">KD</button>
            {menuOpen && <div className="absolute right-0 top-12 z-30 w-44 rounded-xl border border-slate-100 bg-white p-2 shadow-card"><Link onClick={() => setMenuOpen(false)} href="/profile" className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-mist">Profile & settings</Link><button onClick={() => void logout()} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-mist"><LogOut size={15} /> Sign out</button></div>}
          </div>
        </header>
        {logoutError && <p role="alert" className="border-b border-red-200 bg-red-50 px-5 py-3 text-xs text-red-700 sm:px-8">{logoutError}</p>}
        {offline && <div role="status" className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900 sm:px-8"><span>You’re offline. Live account data and actions may be unavailable.</span><button type="button" onClick={() => window.location.reload()} className="min-h-9 rounded-full border border-amber-300 px-3 font-bold">Retry connection</button></div>}
        <main className="mx-auto max-w-6xl px-5 pb-24 pt-7 sm:px-8 lg:pb-10 lg:pt-9">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white px-2 py-2 lg:hidden">
          {links.slice(0, 5).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`flex min-h-12 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${pathname === href ? "text-forest" : "text-slate-400"}`}><Icon size={19} /><span>{label === "Apply for a loan" ? "Apply" : label.split(" ")[0]}</span></Link>)}
        </nav>
      </div>
    </div>
  );
}
