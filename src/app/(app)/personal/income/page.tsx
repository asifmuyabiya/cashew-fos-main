import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { incomeService } from "@/features/personal/services/income.service";
import { MoneyDisplay } from "@/components/common/money-display";
import { EmptyState } from "@/components/common/empty-state";

export default async function IncomePage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireUser();
  const { page } = await searchParams;
  const res = await incomeService.list({ page: Number(page ?? 1), pageSize: 20 });
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Income" description="Track all personal and business income" />
      {res.data.length ? (
        <div className="rounded-2xl border bg-card divide-y">
          {res.data.map((r) => (
            <div key={r.id} className="flex justify-between p-3 text-sm"><span>{r.received_on} \u00b7 {r.source}</span><MoneyDisplay amount={r.amount} className="text-emerald-600 font-medium" /></div>
          ))}
        </div>
      ) : <EmptyState title="No income recorded yet" description="Record your first income entry." />}
    </div>
  );
}
