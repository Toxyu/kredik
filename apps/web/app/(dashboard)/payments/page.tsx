import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PaymentHistory } from "@/components/payments/payment-history";
export default function PaymentsPage() {
  return <DashboardShell><p className="text-xs font-bold uppercase tracking-[.16em] text-gold">Account transactions</p><h1 className="mt-2 text-3xl font-extrabold text-forest">Payments</h1><p className="mt-2 text-sm text-slate-500">Review payment records linked to your account.</p><PaymentHistory /></DashboardShell>;
}
