import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { expenseService } from "@/features/personal/services/expense.service";
import { MoneyDisplay } from "@/components/common/money-display";
import { EmptyState } from "@/components/common/empty-state";

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireUser();
  const { page } = await searchParams;
  const res = await expenseService.list({ page: Number(page ?? 1), pageSize: 20 });
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Expenses" description="Track and categorize all spending" />
      {res.data.length ? (
        <div className="rounded-2xl border bg-card divide-y">
          {res.data.map((r) => (
            <div key={r.id} className="flex justify-between p-3 text-sm"><span>{r.spent_on} \u00b7 {r.payee ?? "\u2014"}</span><MoneyDisplay amount={r.amount} className="text-rose-600 font-medium" /></div>
          ))}
        </div>
      ) : <EmptyState title="No expenses recorded yet" description="Record your first expense." />}
    </div>
  );
}
