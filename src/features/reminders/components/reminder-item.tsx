"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { snoozeReminderAction, setReminderStatusAction } from "../actions/reminder.actions";

export function ReminderItem({ reminder }: { reminder: { id: string; title: string; message: string | null } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh(); });
  return (
    <div className="flex items-center justify-between rounded-2xl border bg-card p-4">
      <div><p className="text-sm font-medium">{reminder.title}</p><p className="text-xs text-muted-foreground">{reminder.message}</p></div>
      <div className="flex gap-2">
        <button className="text-sm text-muted-foreground" disabled={pending} onClick={() => act(() => snoozeReminderAction(reminder.id, new Date(Date.now() + 864e5).toISOString()))}>Snooze</button>
        <button className="text-sm text-muted-foreground" disabled={pending} onClick={() => act(() => setReminderStatusAction(reminder.id, "DONE"))}>Done</button>
      </div>
    </div>
  );
}
