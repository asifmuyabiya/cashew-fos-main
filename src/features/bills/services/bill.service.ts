"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext, assertWritable } from "@/lib/auth/context";
import { validate } from "@/lib/validation/validate";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";
import { z } from "zod";

const billSchema = z.object({
  supplier_id: z.string().uuid(), bill_no: z.string().min(1),
  bill_date: z.string(), due_date: z.string(), currency: z.string().length(3).default("INR"),
  lines: z.array(z.object({
    product_id: z.string().uuid(), warehouse_id: z.string().uuid(),
    quantity_kg: z.number().positive(), rate: z.number().nonnegative(),
    tax_rate: z.number().min(0).max(100).default(0),
    lot_no: z.string().optional(), moisture_pct: z.number().min(0).max(100).optional(),
  })).min(1, "At least one line is required"),
});

export const billService = {
  async post(input: z.infer<typeof billSchema>) {
    const ctx = await requireAuthContext(); assertWritable(ctx);
    const c = validate(billSchema, input);
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("post_bill", { p_tenant_id: ctx.tenantId, p_user_id: ctx.userId, p_supplier_id: c.supplier_id, p_bill_no: c.bill_no, p_bill_date: c.bill_date, p_due_date: c.due_date, p_currency: c.currency, p_lines: c.lines });
    if (error) throw mapPostgresError(error, "bill");
    return data as string;
  },
};
