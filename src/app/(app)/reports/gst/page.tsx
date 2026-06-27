import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { reportService } from "@/features/reports/services/report.service";
import { MoneyDisplay } from "@/components/common/money-display";

export default async function GstPage() {
  await requireUser();
  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const g = await reportService.gst(from, to) as { outputTax: number; inputTax: number; netPayable: number };
  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      <PageHeader title="GST Summary" description={`${from} to ${to}`} />
      <div className="rounded-2xl border bg-card divide-y">
        <div className="flex justify-between p-3 text-sm"><span>Output Tax (Sales)</span><MoneyDisplay amount={g.outputTax} /></div>
        <div className="flex justify-between p-3 text-sm"><span>Input Tax (Purchases)</span><MoneyDisplay amount={g.inputTax} /></div>
        <div className="flex justify-between p-3 font-semibold"><span>Net Payable</span><MoneyDisplay amount={g.netPayable} /></div>
      </div>
    </div>
  );
}
