import type { ReminderRule, ReminderCandidate, AdminDB } from "../types";
const DUE_SOON_DAYS = 3;
export const payableDueRule: ReminderRule = {
  name: "payable-due",
  async generate(db: AdminDB, tenantId: string, now: Date): Promise<ReminderCandidate[]> {
    const horizon = new Date(now); horizon.setDate(horizon.getDate() + DUE_SOON_DAYS);
    const { data } = await db.from("payables").select("bill_id, balance, due_date, is_overdue, suppliers:suppliers(name)").eq("tenant_id", tenantId).gt("balance", 0).lte("due_date", horizon.toISOString().slice(0, 10));
    return (data ?? []).map((p) => {
      const name = (p.suppliers as { name?: string } | null)?.name ?? "Supplier";
      return { tenant_id: tenantId, user_id: null, natural_key: `BILL_DUE:${p.bill_id}`, reminder_type: "BILL_DUE" as const, title: p.is_overdue ? `Payment overdue: ${name}` : `Pay soon: ${name}`, message: `\u20b9${Number(p.balance).toLocaleString("en-IN")} ${p.is_overdue ? "overdue" : `due ${p.due_date}`}.`, target_type: "BILL", target_id: p.bill_id, remind_at: now.toISOString(), channels: ["PUSH"] };
    });
  },
};
