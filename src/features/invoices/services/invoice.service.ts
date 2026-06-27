"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext, assertWritable } from "@/lib/auth/context";
import { validate } from "@/lib/validation/validate";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";
import { z } from "zod";

const invoiceSchema = z.object({
  customer_id: z.string().uuid(), invoice_no: z.string().min(1),
  invoice_date: z.string(), due_date: z.string(), currency: z.string().length(3).default("INR"),
  lines: z.array(z.object({
    product_id: z.string().uuid(), warehouse_id: z.string().uuid(),
    quantity_kg: z.number().positive(), rate: z.number().nonnegative(), tax_rate: z.number().min(0).max(100).default(0),
  })).min(1, "At least one line is required"),
});

export const invoiceService = {
  async post(input: z.infer<typeof invoiceSchema>) {
    const ctx = await requireAuthContext(); assertWritable(ctx);
    const c = validate(invoiceSchema, input);
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("post_invoice", { p_tenant_id: ctx.tenantId, p_user_id: ctx.userId, p_customer_id: c.customer_id, p_invoice_no: c.invoice_no, p_invoice_date: c.invoice_date, p_due_date: c.due_date, p_currency: c.currency, p_lines: c.lines });
    if (error) throw mapPostgresError(error, "invoice");
    return data as string;
  },
};
