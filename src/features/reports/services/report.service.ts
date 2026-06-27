"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { requirePermission } from "@/lib/auth/rbac";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";

export const reportService = {
  async pnl(from: string, to: string) {
    const ctx = await requireAuthContext(); requirePermission(ctx, "reports:view");
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("report_pnl", { p_tenant_id: ctx.tenantId, p_from: from, p_to: to });
    if (error) throw mapPostgresError(error, "report"); return data;
  },
  async aging(kind: "AR" | "AP") {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("report_aging", { p_tenant_id: ctx.tenantId, p_kind: kind });
    if (error) throw mapPostgresError(error, "report"); return data;
  },
  async inventoryValuation() {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("report_inventory_valuation", { p_tenant_id: ctx.tenantId });
    if (error) throw mapPostgresError(error, "report"); return data;
  },
  async cashFlow(from: string, to: string) {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("report_cash_flow", { p_tenant_id: ctx.tenantId, p_from: from, p_to: to });
    if (error) throw mapPostgresError(error, "report"); return data;
  },
  async gst(from: string, to: string) {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("report_gst", { p_tenant_id: ctx.tenantId, p_from: from, p_to: to });
    if (error) throw mapPostgresError(error, "report"); return data;
  },
};
