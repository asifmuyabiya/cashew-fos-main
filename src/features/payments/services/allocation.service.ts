"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext, assertWritable } from "@/lib/auth/context";
import { validate } from "@/lib/validation/validate";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";
import { z } from "zod";

const receiptSchema = z.object({
  customer_id: z.string().uuid(), account_id: z.string().uuid(), receipt_no: z.string().min(1),
  received_on: z.string(), method: z.enum(["CASH", "BANK", "UPI", "CHEQUE", "OTHER"]).default("CASH"),
  currency: z.string().length(3).default("INR"),
  allocations: z.array(z.object({ invoice_id: z.string().uuid(), amount: z.number().positive() })).min(1),
});
const paymentSchema = z.object({
  supplier_id: z.string().uuid(), account_id: z.string().uuid(), payment_no: z.string().min(1),
  paid_on: z.string(), method: z.enum(["CASH", "BANK", "UPI", "CHEQUE", "OTHER"]).default("CASH"),
  currency: z.string().length(3).default("INR"),
  allocations: z.array(z.object({ bill_id: z.string().uuid(), amount: z.number().positive() })).min(1),
});

export const allocationService = {
  async postReceipt(input: z.infer<typeof receiptSchema>) {
    const ctx = await requireAuthContext(); assertWritable(ctx);
    const c = validate(receiptSchema, input);
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("post_receipt", { p_tenant_id: ctx.tenantId, p_user_id: ctx.userId, p_customer_id: c.customer_id, p_account_id: c.account_id, p_receipt_no: c.receipt_no, p_received_on: c.received_on, p_method: c.method, p_currency: c.currency, p_allocations: c.allocations });
    if (error) throw mapPostgresError(error, "receipt");
    return data as string;
  },
  async postPayment(input: z.infer<typeof paymentSchema>) {
    const ctx = await requireAuthContext(); assertWritable(ctx);
    const c = validate(paymentSchema, input);
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("post_payment", { p_tenant_id: ctx.tenantId, p_user_id: ctx.userId, p_supplier_id: c.supplier_id, p_account_id: c.account_id, p_payment_no: c.payment_no, p_paid_on: c.paid_on, p_method: c.method, p_currency: c.currency, p_allocations: c.allocations });
    if (error) throw mapPostgresError(error, "payment");
    return data as string;
  },
};
