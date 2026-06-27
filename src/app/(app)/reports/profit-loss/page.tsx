import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { reportService } from "@/features/reports/services/report.service";
import { MoneyDisplay } from "@/components/common/money-display";

export default async function PnLPage() {
  await requireUser();
  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const pnl = await reportService.pnl(from, to) as { netProfit: number; lines: { account: string; type: string; amount: number }[] };
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Profit & Loss" description={`${from} to ${to}`} />
      <div className="rounded-2xl border bg-card divide-y">
        {pnl.lines.map((l, i) => (<div key={i} className="flex justify-between p-3 text-sm"><span>{l.account} <span className="text-xs text-muted-foreground">({l.type})</span></span><MoneyDisplay amount={l.amount} /></div>))}
        <div className="flex justify-between p-3 font-semibold"><span>Net Profit</span><MoneyDisplay amount={pnl.netProfit} className={pnl.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"} /></div>
      </div>
    </div>
  );
}
