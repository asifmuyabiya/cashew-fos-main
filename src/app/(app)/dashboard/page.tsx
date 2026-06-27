import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { dashboardService } from "@/features/dashboard/services/dashboard.service";
import { MoneyDisplay } from "@/components/common/money-display";
import { ProgressMeter } from "@/components/common/progress-meter";

export default async function DashboardPage() {
  await requireUser();
  return (
    <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6">
      <PageHeader title="Dashboard" description="Your complete financial position" />
      <Suspense fallback={<Skeleton />}><Metrics /></Suspense>
      <Suspense fallback={<Skeleton />}><Budget /></Suspense>
    </div>
  );
}

async function Metrics() {
  const [m, nw] = await Promise.all([dashboardService.metrics(), dashboardService.netWorth()]);
  const cards: [string, number, string][] = [
    ["Net Worth", nw.netWorth, "text-primary"], ["Cash in Hand", m.cash, "text-emerald-600"],
    ["Bank Balance", m.bank, "text-emerald-600"], ["Mobile Banking", m.mobile, "text-emerald-600"],
    ["Inventory Value", m.inventoryValue, "text-violet-600"], ["Receivable", m.receivable, "text-sky-600"],
    ["Payable", m.payable, "text-amber-600"], ["Today Income", m.todayIncome, "text-emerald-600"],
    ["Today Expense", m.todayExpense, "text-rose-600"], ["Monthly Profit", m.monthlyProfit, "text-primary"],
  ];
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {cards.map(([label, value, color]) => (
        <div key={label} className="rounded-2xl border bg-card p-4 shadow-sm">
          <p className="text-xs uppercase text-muted-foreground">{label}</p>
          <p className={`mt-2 text-xl font-semibold ${color}`}><MoneyDisplay amount={value} /></p>
        </div>
      ))}
    </div>
  );
}

async function Budget() {
  const b = await dashboardService.budgetStatus();
  if (!b.lines.length) return null;
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex justify-between"><h3 className="text-sm font-medium uppercase text-muted-foreground">Budget Status</h3><span className="text-xs text-muted-foreground">{b.label}</span></div>
      {b.lines.map((l) => (
        <div key={l.category} className="space-y-1.5">
          <div className="flex justify-between text-sm"><span>{l.category}</span><span className="text-muted-foreground">{l.percent}%</span></div>
          <ProgressMeter value={l.percent} />
        </div>
      ))}
    </div>
  );
}

function Skeleton() { return <div className="h-32 animate-pulse rounded-2xl bg-muted/40" />; }
