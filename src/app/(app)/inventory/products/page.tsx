import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { inventoryService } from "@/features/inventory/services/inventory.service";
import { MoneyDisplay } from "@/components/common/money-display";
import { EmptyState } from "@/components/common/empty-state";

export default async function ProductsPage() {
  await requireUser();
  const products = await inventoryService.stockSummary();
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Inventory" description="Cashew grades, stock levels and valuation" />
      {products.length ? (
        <div className="rounded-2xl border bg-card divide-y">
          {products.map((p) => (
            <div key={p.id} className="flex justify-between p-3 text-sm">
              <span>{p.name} {p.is_low_stock && <span className="ml-2 text-xs text-rose-600">Low</span>}</span>
              <span className="text-muted-foreground">{p.quantity_kg} kg \u00b7 <MoneyDisplay amount={p.inventory_value} /></span>
            </div>
          ))}
        </div>
      ) : <EmptyState title="No products yet" description="Add cashew grades to track inventory." />}
    </div>
  );
}
