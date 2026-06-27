"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext, assertWritable } from "@/lib/auth/context";
import { validate } from "@/lib/validation/validate";
import type { ListParams } from "@/lib/db/models";
import { z } from "zod";

const expenseSchema = z.object({
  payee: z.string().optional().nullable(), amount: z.coerce.number().positive(),
  spent_on: z.string(), account_id: z.string().uuid(),
  category_id: z.string().uuid().optional().nullable(), notes: z.string().optional().nullable(),
});

export const expenseService = {
  async list(params: ListParams) {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const page = Math.max(1, params.page ?? 1); const pageSize = params.pageSize ?? 20;
    const { data, count } = await db.from("expense_records").select("*", { count: "exact" }).eq("tenant_id", ctx.tenantId).is("deleted_at", null).order("spent_on", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
    return { data: data ?? [], total: count ?? 0, page, pageSize, totalPages: Math.ceil((count ?? 0) / pageSize) };
  },
  async create(input: z.infer<typeof expenseSchema>) {
    const ctx = await requireAuthContext(); assertWritable(ctx);
    const c = validate(expenseSchema, input);
    const db = await createSupabaseServerClient();
    const { data, error } = await db.from("expense_records").insert({ ...c, tenant_id: ctx.tenantId, created_by: ctx.userId }).select("*").single();
    if (error) throw error;
    return data;
  },
};
