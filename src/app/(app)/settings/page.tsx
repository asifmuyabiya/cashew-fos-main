import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import Link from "next/link";
const sections = [["Team & Roles","/settings/team"],["Chart of Accounts","/settings/accounts"],["Categories","/settings/categories"],["Currencies & FX","/settings/currencies"],["Activity Log","/settings/activity"],["Notifications","/settings/notifications"]];
export default async function SettingsPage() {
  await requireUser();
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Settings" description="Configure your business" />
      <div className="rounded-2xl border bg-card divide-y">{sections.map(([name, href]) => (<Link key={href} href={href} className="block p-4 text-sm hover:bg-muted/40">{name}</Link>))}</div>
    </div>
  );
}
