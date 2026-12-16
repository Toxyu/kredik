import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";

const sections = [
  ["Who controls information", "This repository is a product demonstration. Before production, the operator, its contact details and any data-protection-officer contact must be named here and registered where required. Do not enter real identity, credit or financial information in the demo."],
  ["Information and purpose", "A live service may process registration and contact details, identity and KRA information, employment and affordability records, applications, repayments, support requests and security logs only for specified, lawful and disclosed purposes. Optional analytics or marketing use requires its own appropriate notice and choice."],
  ["Storage and security", "Production account, application and audit records are held in Supabase Postgres and protected by Supabase Auth and row-level security. KYC documents are stored in a private bucket. Role and sensitive financial fields are not accepted from frontend forms. Secret keys are server-side only and must never be exposed to browser code."],
  ["Sharing and transfers", "A live operator must identify recipients such as payment providers, credit-reference bureaus, cloud hosts and messaging services, explain their roles, and document safeguards for any transfer outside Kenya. This demo has no live Daraja, bureau, email or SMS integrations."],
  ["Retention and deletion", "A live service must state retention periods and provide a verified process to access, correct, object to, port or request deletion of personal data where applicable. Retention must preserve legally required audit and transaction records even when account data is deleted."],
  ["Rights and complaints", "Data-subject rights and complaint routes are governed by applicable law, including the Data Protection Act, 2019. A production operator must supply its real contact details and explain how to raise a complaint with the Office of the Data Protection Commissioner where applicable."],
];

export default function PrivacyPage() {
  return <>
    <SiteHeader />
    <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Data protection</p>
      <h1 className="mt-2 text-3xl font-extrabold text-forest">Privacy notice</h1>
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">Demo notice only. It does not replace a controller-specific privacy notice or a Data Protection Act, 2019 compliance assessment.</p>
      <div className="mt-7 space-y-6">{sections.map(([title, text]) => <section key={title}><h2 className="font-extrabold text-forest">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></section>)}</div>
      <p className="mt-8 text-sm text-slate-500">See <Link href="/terms" className="font-bold text-forest underline">demo terms and conditions</Link>.</p>
    </main>
  </>;
}
