"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Bell, CircleHelp, FileText, Home, Landmark, LogOut, PiggyBank, UserRound, WalletCards } from "lucide-react";
import { signOut } from "@/lib/auth";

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
  async function logout() {
    await signOut().catch(() => undefined);
    window.location.href = "/";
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
          {links.map(({ href, label, icon: Icon }) => {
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
          <p className="hidden text-sm font-medium text-slate-500 lg:block">Your money, moving forward.</p>
          <div className="ml-auto flex items-center gap-3"><button aria-label="Notifications" className="grid size-10 place-items-center rounded-full text-slate-500 hover:bg-mist"><Bell size={18} /></button><div className="grid size-9 place-items-center rounded-full bg-[#E4EFE9] text-sm font-bold text-forest">AM</div></div>
        </header>
        <main className="mx-auto max-w-6xl px-5 pb-24 pt-7 sm:px-8 lg:pb-10 lg:pt-9">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white px-2 py-2 lg:hidden">
          {links.slice(0, 5).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`flex min-h-12 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${pathname === href ? "text-forest" : "text-slate-400"}`}><Icon size={19} /><span>{label === "Apply for a loan" ? "Apply" : label.split(" ")[0]}</span></Link>)}
        </nav>
      </div>
    </div>
  );
}
