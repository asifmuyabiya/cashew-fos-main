import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import Link from "next/link";
const reports = [["Profit & Loss","/reports/profit-loss"],["Cash Flow","/reports/cash-flow"],["AR Aging","/receivables"],["AP Aging","/payables"],["Inventory Valuation","/reports/inventory-valuation"],["GST Summary","/reports/gst"]];
export default async function ReportsPage() {
  await requireUser();
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Reports" description="Financial statements and analysis" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reports.map(([name, href]) => (<Link key={href} href={href} className="rounded-2xl border bg-card p-5 shadow-sm hover:bg-muted/40"><p className="font-medium">{name}</p></Link>))}
      </div>
    </div>
  );
}
