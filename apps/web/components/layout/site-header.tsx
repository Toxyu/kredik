"use client";

import Link from "next/link";
import { ArrowUpRight, Landmark } from "lucide-react";
import { useEffect, useState } from "react";
import { readLanguageCookie, writeLanguageCookie } from "@/lib/i18n";

export function SiteHeader() {
  const [swahili, setSwahili] = useState(false);
  useEffect(() => setSwahili(readLanguageCookie() === "sw"), []);
  function toggleLanguage() {
    const nextLanguage = !swahili;
    writeLanguageCookie(nextLanguage ? "sw" : "en");
    setSwahili(nextLanguage);
  }
  return (
    <header className="sticky top-0 z-30 border-b border-forest/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="KREDIK home">
          <span className="grid size-10 place-items-center rounded-xl bg-forest text-white"><Landmark size={21} /></span>
          <span className="text-xl font-extrabold tracking-tight text-forest">KREDIK<span className="text-gold">.</span></span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
          <Link href="/#products" className="hover:text-forest">{swahili ? "Mikopo yetu" : "Our loans"}</Link>
          <Link href="/#how-it-works" className="hover:text-forest">{swahili ? "Jinsi inavyofanya kazi" : "How it works"}</Link>
          <Link href="/#trust" className="hover:text-forest">{swahili ? "Kuhusu KREDIK" : "About KREDIK"}</Link>
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleLanguage} aria-label={swahili ? "Switch to English" : "Badilisha lugha iwe Kiswahili"} className="min-h-10 rounded-lg border border-slate-200 px-2.5 text-[10px] font-extrabold text-slate-600 hover:bg-mist">{swahili ? "SW" : "EN"} / {swahili ? "EN" : "SW"}</button>
          <Link href="/login" className="hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-forest hover:bg-forest/5 sm:block">{swahili ? "Ingia" : "Log in"}</Link>
          <Link href="/register" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#082e23]">
            {swahili ? "Anza sasa" : "Get started"} <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}
