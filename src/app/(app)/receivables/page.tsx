import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { reportService } from "@/features/reports/services/report.service";
import { MoneyDisplay } from "@/components/common/money-display";

async function AgingView({ kind, title, color }: { kind: "AR" | "AP"; title: string; color: string }) {
  const a = await reportService.aging(kind) as Record<string, number>;
  const buckets: [string, number][] = [["Current", a.current], ["1-30", a.d1_30], ["31-60", a.d31_60], ["61-90", a.d61_90], ["90+", a.d90_plus]];
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <PageHeader title={title} description="Outstanding balances by age" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {buckets.map(([label, v]) => (<div key={label} className="rounded-2xl border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">{label}</p><p className={`mt-2 text-lg font-semibold ${color}`}><MoneyDisplay amount={v ?? 0} /></p></div>))}
      </div>
      <div className="rounded-2xl border bg-card p-4 text-sm">Total: <MoneyDisplay amount={a.total ?? 0} className="font-semibold" /></div>
    </div>
  );
}
export default async function ReceivablesPage() { await requireUser(); return AgingView({ kind: "AR", title: "Receivables", color: "text-sky-600" }); }
