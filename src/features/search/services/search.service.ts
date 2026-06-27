"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";

export const searchService = {
  async query(q: string) {
    if (q.trim().length < 2) return { customers: [], suppliers: [], products: [], invoices: [] };
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data } = await db.rpc("global_search", { p_tenant_id: ctx.tenantId, p_q: q.trim() });
    return data ?? {};
  },
};
