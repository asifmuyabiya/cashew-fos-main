import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { supplierService } from "@/features/suppliers/services/supplier.service";
import { EmptyState } from "@/components/common/empty-state";

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  await requireUser();
  const { page, q } = await searchParams;
  const res = await supplierService.list({ page: Number(page ?? 1), search: q });
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Suppliers" description="Manage suppliers and payables" />
      {res.data.length ? (
        <div className="rounded-2xl border bg-card divide-y">
          {res.data.map((s) => (<div key={s.id} className="flex justify-between p-3 text-sm"><span>{s.name}</span><span className="text-muted-foreground">{s.phone}</span></div>))}
        </div>
      ) : <EmptyState title="No suppliers yet" description="Add your first supplier." />}
    </div>
  );
}
