import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { customerService } from "@/features/customers/services/customer.service";
import { EmptyState } from "@/components/common/empty-state";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  await requireUser();
  const { page, q } = await searchParams;
  const res = await customerService.list({ page: Number(page ?? 1), search: q });
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Customers" description="Manage customers and receivables" />
      {res.data.length ? (
        <div className="rounded-2xl border bg-card divide-y">
          {res.data.map((c) => (<div key={c.id} className="flex justify-between p-3 text-sm"><span>{c.name}</span><span className="text-muted-foreground">{c.phone}</span></div>))}
        </div>
      ) : <EmptyState title="No customers yet" description="Add your first customer to start invoicing." />}
    </div>
  );
}
