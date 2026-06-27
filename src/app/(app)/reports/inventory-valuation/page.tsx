import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { reportService } from "@/features/reports/services/report.service";
import { MoneyDisplay } from "@/components/common/money-display";

export default async function InventoryValuationPage() {
  await requireUser();
  const rows = await reportService.inventoryValuation() as { product: string; grade: string; quantityKg: number; avgCost: number; totalValue: number }[];
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Inventory Valuation" description="Stock value by grade (weighted average cost)" />
      <div className="rounded-2xl border bg-card divide-y">
        {rows.map((r, i) => (<div key={i} className="flex justify-between p-3 text-sm"><span>{r.product} {r.grade && `(${r.grade})`} \u00b7 {r.quantityKg} kg</span><MoneyDisplay amount={r.totalValue} /></div>))}
      </div>
    </div>
  );
}
