import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { budgetService } from "@/features/personal/services/budget.service";
import { ProgressMeter } from "@/components/common/progress-meter";
import { MoneyDisplay } from "@/components/common/money-display";
import { EmptyState } from "@/components/common/empty-state";

export default async function BudgetPage() {
  await requireUser();
  const status = await budgetService.currentStatus();
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Budget" description={status ? `${status.label} budget vs actual` : "Set up your monthly budget"} />
      {status && status.lines.length ? (
        <div className="space-y-4 rounded-2xl border bg-card p-5">
          {status.lines.map((l) => (
            <div key={l.category} className="space-y-1.5">
              <div className="flex justify-between text-sm"><span>{l.category}</span><span className="text-muted-foreground"><MoneyDisplay amount={l.spent} /> / <MoneyDisplay amount={l.limit} /> ({l.percent}%)</span></div>
              <ProgressMeter value={l.percent} />
            </div>
          ))}
        </div>
      ) : <EmptyState title="No budget set for this period" description="Create category budgets to track spending." />}
    </div>
  );
}
