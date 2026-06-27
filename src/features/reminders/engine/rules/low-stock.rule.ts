import type { ReminderRule, ReminderCandidate, AdminDB } from "../types";
export const lowStockRule: ReminderRule = {
  name: "low-stock",
  async generate(db: AdminDB, tenantId: string, now: Date): Promise<ReminderCandidate[]> {
    const { data: products } = await db.from("products").select("id, name, grade, reorder_level").eq("tenant_id", tenantId).eq("is_active", true).is("deleted_at", null).gt("reorder_level", 0);
    if (!products?.length) return [];
    const { data: lots } = await db.from("stock_lots").select("product_id, remaining_qty_kg").eq("tenant_id", tenantId).gt("remaining_qty_kg", 0);
    const onHand = new Map<string, number>();
    for (const lot of lots ?? []) onHand.set(lot.product_id, (onHand.get(lot.product_id) ?? 0) + Number(lot.remaining_qty_kg));
    const out: ReminderCandidate[] = [];
    for (const p of products) {
      const qty = onHand.get(p.id) ?? 0;
      if (qty <= Number(p.reorder_level)) out.push({ tenant_id: tenantId, user_id: null, natural_key: `LOW_STOCK:${p.id}`, reminder_type: "LOW_STOCK", title: `Low stock: ${p.name}`, message: `${qty.toLocaleString("en-IN")} kg remaining (reorder at ${p.reorder_level} kg).`, target_type: "PRODUCT", target_id: p.id, remind_at: now.toISOString(), channels: ["PUSH"] });
    }
    return out;
  },
};
