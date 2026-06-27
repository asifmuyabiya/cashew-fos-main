"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";

export const dashboardService = {
  async metrics() {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("dashboard_metrics", { p_tenant_id: ctx.tenantId });
    if (error) throw mapPostgresError(error, "dashboard");
    return data as Record<string, number>;
  },
  async netWorth() {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("net_worth", { p_tenant_id: ctx.tenantId });
    if (error) throw mapPostgresError(error, "net_worth");
    return data as Record<string, number>;
  },
  async upcomingReminders() {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data } = await db.from("reminders").select("id, title, message, reminder_type, remind_at").eq("tenant_id", ctx.tenantId).eq("status", "PENDING").order("remind_at").limit(8);
    return data ?? [];
  },
  async budgetStatus() {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const today = new Date().toISOString().slice(0, 10);
    const { data: period } = await db.from("budget_periods").select("id,label,period_start,period_end").eq("tenant_id", ctx.tenantId).lte("period_start", today).gte("period_end", today).eq("status", "OPEN").maybeSingle();
    if (!period) return { label: "\u2014", lines: [], overallPercent: 0 };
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
