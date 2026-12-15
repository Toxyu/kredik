import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";

export default function ForgotPasswordPage() {
  return <main className="flex min-h-screen items-center justify-center bg-mist p-5"><section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-card"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#EAF2ED] text-forest"><KeyRound /></span><h1 className="mt-5 text-2xl font-extrabold text-forest">Password recovery</h1><p className="mt-3 text-sm leading-6 text-slate-500">Secure email and SMS delivery is not configured in this demo. Contact help@kredik.co.ke for assistance.</p><Link href="/login" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-forest px-5 text-sm font-bold text-white"><ArrowLeft size={15} /> Return to log in</Link></section></main>;
}
