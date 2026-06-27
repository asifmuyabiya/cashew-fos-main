import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPush } from "@/lib/fcm/admin";
import { nextOccurrence, isRecurrence } from "../lib/recurrence";

export async function runReminderDispatch(now = new Date()) {
  const admin = createSupabaseAdminClient();
  const { data: due } = await admin.from("reminders").select("*").lte("remind_at", now.toISOString()).in("status", ["PENDING", "SNOOZED"]).order("remind_at", { ascending: true }).limit(500);
  let sent = 0; const pruneTokens: string[] = [];
  for (const reminder of due ?? []) {
    let q = admin.from("push_subscriptions").select("id, endpoint").eq("tenant_id", reminder.tenant_id);
    if (reminder.user_id) q = q.eq("user_id", reminder.user_id);
    const { data: subs } = await q;
    let anySent = false;
    for (const sub of subs ?? []) {
      const res = await sendPush(sub.endpoint, { title: reminder.title, body: reminder.message ?? "", data: { reminderId: reminder.id, type: reminder.reminder_type, targetType: reminder.target_type ?? "", targetId: reminder.target_id ?? "" } });
      await admin.from("reminder_dispatch_log").insert({ tenant_id: reminder.tenant_id, reminder_id: reminder.id, channel: "PUSH", status: res.ok ? "SENT" : "FAILED", error: res.ok ? null : res.error });
      if (res.ok) { anySent = true; sent++; } else if (res.invalidToken) pruneTokens.push(sub.id);
    }
    if (isRecurrence(reminder.recurrence)) {
      const next = nextOccurrence(reminder.recurrence, new Date(reminder.remind_at));
      if (next) await admin.from("reminders").update({ remind_at: next.toISOString(), status: "PENDING", snoozed_until: null }).eq("id", reminder.id);
      else await admin.from("reminders").update({ status: "DONE" }).eq("id", reminder.id);
    } else if (anySent) {
      await admin.from("reminders").update({ status: "SENT" }).eq("id", reminder.id);
    }
  }
  if (pruneTokens.length) await admin.from("push_subscriptions").delete().in("id", pruneTokens);
  return { sent, dispatched: due?.length ?? 0 };
}
