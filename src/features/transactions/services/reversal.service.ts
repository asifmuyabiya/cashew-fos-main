"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { requirePermission } from "@/lib/auth/rbac";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";

export const reversalService = {
  async voidInvoice(invoiceId: string, reason: string) {
    const ctx = await requireAuthContext(); requirePermission(ctx, "accounts:write");
    const db = await createSupabaseServerClient();
    const { error } = await db.rpc("void_invoice", { p_tenant_id: ctx.tenantId, p_user_id: ctx.userId, p_invoice_id: invoiceId, p_reason: reason });
    if (error) throw mapPostgresError(error, "invoice");
    return true;
  },
  async voidBill(billId: string, reason: string) {
    const ctx = await requireAuthContext(); requirePermission(ctx, "accounts:write");
    const db = await createSupabaseServerClient();
    const { error } = await db.rpc("void_bill", { p_tenant_id: ctx.tenantId, p_user_id: ctx.userId, p_bill_id: billId, p_reason: reason });
    if (error) throw mapPostgresError(error, "bill");
    return true;
  },
};
