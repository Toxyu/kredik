import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";

const sections = [
  ["Demo status", "KREDIK in this build is a software demonstration, not a credit offer, deposit-taking service or representation that the operator holds a Central Bank of Kenya licence. No demo transaction moves money. A real lender must identify its licensed legal entity and provide final, product-specific disclosures before accepting an application."],
  ["Interest, fees and repayment", "The calculator illustrates reducing-balance interest and the processing fee displayed for the selected product. Actual interest, fees, insurance, repayment dates and total cost must be set out in a written offer before a borrower accepts. No additional fee should be inferred from this demonstration."],
  ["Late payment and default", "A final credit agreement must disclose a late penalty of 2% per month, how it is calculated, grace periods, collection practices and the consequences of default. A lender must not apply any charge before contractual and lawful disclosures are complete."],
  ["Affordability and payroll deductions", "A real lender must assess affordability and comply with applicable Kenyan law and payroll rules. Any one-third net-pay safeguard shown for civil-servant checkoff is an illustrative screening rule, not a statement that an application is approved or that payroll deductions are authorized."],
  ["Credit reference bureaus", "Any real credit-reference-bureau inquiry or adverse listing requires a lawful basis, accurate records, required notices and dispute processes. Subject to the written agreement and applicable law, negative reporting may occur after 90 days of delinquency only after required notices and records checks."],
  ["Cooling-off and cancellation", "Before a real product is offered, the lender must disclose whether a seven-day cooling-off right applies, when it begins, how to exercise it and any lawful consequences. This demonstration does not create a credit agreement or determine an individual cancellation right."],
  ["Complaints", "Demo users can contact help@kredik.co.ke for product feedback. A live provider must publish its complaint-handling process and applicable escalation channels, including any relevant Central Bank of Kenya process, in reviewed customer disclosures."],
  ["Governing requirements", "A live service must be reviewed against applicable Kenyan laws and regulations, including consumer-credit and digital-credit rules and the Data Protection Act, 2019. These demo terms are informational and are not legal advice or a substitute for counsel-approved contractual terms."],
];

export default function TermsPage() {
  return <>
    <SiteHeader />
    <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Legal information</p>
      <h1 className="mt-2 text-3xl font-extrabold text-forest">Terms and conditions</h1>
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">Demonstration disclosure: these are explanatory demo terms, not an enforceable lending contract. They require Kenyan legal and compliance review before any live use.</p>
      <div className="mt-7 space-y-6">{sections.map(([title, text]) => <section key={title}><h2 className="font-extrabold text-forest">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></section>)}</div>
      <p className="mt-8 text-sm text-slate-500">Read how demo account information is handled in the <Link href="/privacy" className="font-bold text-forest underline">privacy notice</Link>.</p>
    </main>
  </>;
}
