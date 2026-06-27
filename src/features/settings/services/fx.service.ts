"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { requirePermission } from "@/lib/auth/rbac";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";

export const fxService = {
  async setRate(from: string, to: string, rate: number, asOf: string) {
    const ctx = await requireAuthContext(); requirePermission(ctx, "accounts:write");
    const db = await createSupabaseServerClient();
    const { error } = await db.from("fx_rates").upsert({ tenant_id: ctx.tenantId, from_currency: from, to_currency: to, rate, as_of_date: asOf }, { onConflict: "tenant_id,from_currency,to_currency,as_of_date" });
    if (error) throw mapPostgresError(error, "fx_rate");
    return true;
  },
  async list() {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data } = await db.from("fx_rates").select("*").eq("tenant_id", ctx.tenantId).order("as_of_date", { ascending: false });
    return data ?? [];
  },
};
