"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";

export const budgetService = {
  async currentStatus() {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const today = new Date().toISOString().slice(0, 10);
    const { data: period } = await db.from("budget_periods").select("id,label,period_start,period_end").eq("tenant_id", ctx.tenantId).lte("period_start", today).gte("period_end", today).eq("status", "OPEN").maybeSingle();
    if (!period) return null;
    const { data: lines } = await db.from("budget_lines").select("limit_amount, category_id, categories:categories(name)").eq("tenant_id", ctx.tenantId).eq("period_id", period.id);
    let totalLimit = 0, totalSpent = 0; const result = [];
    for (const l of lines ?? []) {
      const { data: exp } = await db.from("expense_records").select("amount").eq("tenant_id", ctx.tenantId).eq("category_id", l.category_id).gte("spent_on", period.period_start).lte("spent_on", period.period_end).is("deleted_at", null);
      const spent = (exp ?? []).reduce((s, r) => s + Number(r.amount), 0);
      const limit = Number(l.limit_amount); totalLimit += limit; totalSpent += spent;
      result.push({ category: (l.categories as { name?: string } | null)?.name ?? "\u2014", limit, spent, percent: limit > 0 ? Math.round((spent / limit) * 100) : 0 });
    }
    return { label: period.label ?? "", lines: result, overallPercent: totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0 };
  },
};
