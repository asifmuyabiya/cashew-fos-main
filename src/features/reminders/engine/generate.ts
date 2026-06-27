import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ReminderCandidate, ReminderRule } from "./types";
import { dueCollectionRule } from "./rules/due-collection.rule";
import { payableDueRule } from "./rules/payable-due.rule";
import { lowStockRule } from "./rules/low-stock.rule";

const RULES: ReminderRule[] = [dueCollectionRule, payableDueRule, lowStockRule];

export async function runReminderScan(now = new Date()) {
  const admin = createSupabaseAdminClient();
  const { data: tenants } = await admin.from("tenants").select("id").eq("status", "ACTIVE");
  let generated = 0; const errors: { tenant: string; rule: string; error: string }[] = [];
  for (const tenant of tenants ?? []) {
    const candidates: ReminderCandidate[] = [];
    for (const rule of RULES) {
      try { candidates.push(...(await rule.generate(admin, tenant.id, now))); }
      catch (e) { errors.push({ tenant: tenant.id, rule: rule.name, error: String(e) }); }
    }
    if (!candidates.length) continue;
    const rows = candidates.map((c) => ({ tenant_id: c.tenant_id, user_id: c.user_id, natural_key: c.natural_key, reminder_type: c.reminder_type, title: c.title, message: c.message, target_type: c.target_type, target_id: c.target_id, remind_at: c.remind_at, channels: c.channels, status: "PENDING" as const }));
    const { error } = await admin.from("reminders").upsert(rows, { onConflict: "tenant_id,natural_key", ignoreDuplicates: false });
    if (error) errors.push({ tenant: tenant.id, rule: "upsert", error: error.message }); else generated += rows.length;
  }
  return { generated, errors };
}
