import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { reminderService } from "@/features/reminders/services/reminder.service";
import { ReminderItem } from "@/features/reminders/components/reminder-item";

export default async function RemindersPage() {
  await requireUser();
  const reminders = await reminderService.list();
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <PageHeader title="Reminders" description="Due collections, payments, budgets and stock alerts" />
      <div className="space-y-2">{(reminders ?? []).map((r) => <ReminderItem key={r.id} reminder={r} />)}</div>
    </div>
  );
}
