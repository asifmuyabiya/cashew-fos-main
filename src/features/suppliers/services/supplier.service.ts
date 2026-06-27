"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext, assertWritable } from "@/lib/auth/context";
import { SupplierRepository } from "../repository/supplier.repository";
import { validate } from "@/lib/validation/validate";
import type { ListParams } from "@/lib/db/models";
import { z } from "zod";

const supplierSchema = z.object({
  name: z.string().min(1).max(200),
  contact_name: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  address: z.string().optional().nullable(),
  tax_id: z.string().optional().nullable(),
  payment_terms_days: z.number().int().min(0).default(0),
  opening_balance: z.number().default(0),
});

async function repo() {
  const ctx = await requireAuthContext();
  const db = await createSupabaseServerClient();
  return { repo: new SupplierRepository(db, ctx), ctx };
}

export const supplierService = {
  async list(params: ListParams) { const { repo: r } = await repo(); return r.list(params); },
  async create(input: z.infer<typeof supplierSchema>) {
    const { repo: r, ctx } = await repo(); assertWritable(ctx);
    const clean = validate(supplierSchema, input);
    return r.create({ ...clean, email: clean.email || null });
  },
  async update(id: string, input: Partial<z.infer<typeof supplierSchema>>) {
    const { repo: r, ctx } = await repo(); assertWritable(ctx);
    return r.update(id, input);
  },
  async remove(id: string) { const { repo: r, ctx } = await repo(); assertWritable(ctx); return r.remove(id); },
};
