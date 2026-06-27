import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { reportService } from "@/features/reports/services/report.service";
import { MoneyDisplay } from "@/components/common/money-display";

export default async function CashFlowPage() {
  await requireUser();
  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const c = await reportService.cashFlow(from, to) as { inflow: number; outflow: number; net: number };
  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Cash Flow" description={`${from} to ${to}`} />
      <div className="rounded-2xl border bg-card divide-y">
        <div className="flex justify-between p-3 text-sm"><span>Inflow</span><MoneyDisplay amount={c.inflow} className="text-emerald-600" /></div>
        <div className="flex justify-between p-3 text-sm"><span>Outflow</span><MoneyDisplay amount={c.outflow} className="text-rose-600" /></div>
        <div className="flex justify-between p-3 font-semibold"><span>Net</span><MoneyDisplay amount={c.net} /></div>
      </div>
    </div>
  );
}
