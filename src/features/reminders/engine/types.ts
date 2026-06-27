import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export type AdminDB = SupabaseClient<Database>;
export interface ReminderCandidate {
  tenant_id: string; user_id: string | null; natural_key: string;
  reminder_type: "INVOICE_DUE" | "BILL_DUE" | "LOW_STOCK" | "BUDGET_BREACH" | "RECURRING_INCOME" | "RECURRING_EXPENSE" | "CUSTOM";
  title: string; message: string; target_type: string | null; target_id: string | null;
  remind_at: string; channels: string[];
}
export interface ReminderRule {
  readonly name: string;
  generate(db: AdminDB, tenantId: string, now: Date): Promise<ReminderCandidate[]>;
}
