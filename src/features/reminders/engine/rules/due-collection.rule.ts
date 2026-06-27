import type { ReminderRule, ReminderCandidate, AdminDB } from "../types";
const DUE_SOON_DAYS = 3;
export const dueCollectionRule: ReminderRule = {
  name: "due-collection",
  async generate(db: AdminDB, tenantId: string, now: Date): Promise<ReminderCandidate[]> {
    const horizon = new Date(now); horizon.setDate(horizon.getDate() + DUE_SOON_DAYS);
    const { data } = await db.from("receivables").select("invoice_id, customer_id, balance, due_date, is_overdue, customers:customers(name)").eq("tenant_id", tenantId).gt("balance", 0).lte("due_date", horizon.toISOString().slice(0, 10));
    return (data ?? []).map((r) => {
      const name = (r.customers as { name?: string } | null)?.name ?? "Customer";
      const overdue = r.is_overdue;
      return { tenant_id: tenantId, user_id: null, natural_key: `INVOICE_DUE:${r.invoice_id}`, reminder_type: "INVOICE_DUE" as const, title: overdue ? `Overdue: ${name}` : `Payment due soon: ${name}`, message: `\u20b9${Number(r.balance).toLocaleString("en-IN")} ${overdue ? "is overdue" : `due on ${r.due_date}`}.`, target_type: "INVOICE", target_id: r.invoice_id, remind_at: now.toISOString(), channels: ["PUSH"] };
    });
  },
};
