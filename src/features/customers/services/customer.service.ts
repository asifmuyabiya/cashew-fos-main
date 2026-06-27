"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext, assertWritable } from "@/lib/auth/context";
import { CustomerRepository } from "../repository/customer.repository";
import { customerCreateSchema, customerUpdateSchema, type CustomerCreateInput, type CustomerUpdateInput } from "../schemas/customer.schema";
import { validate } from "@/lib/validation/validate";
import type { ListParams } from "@/lib/db/models";

async function repo() {
  const ctx = await requireAuthContext();
  const db = await createSupabaseServerClient();
  return { repo: new CustomerRepository(db, ctx), ctx };
}

export const customerService = {
  async list(params: ListParams) { const { repo: r } = await repo(); return r.list(params); },
  async get(id: string) { const { repo: r } = await repo(); return r.findWithBalance(id); },
  async create(input: CustomerCreateInput) {
    const { repo: r, ctx } = await repo(); assertWritable(ctx);
    const clean = validate(customerCreateSchema, input);
    return r.create({ ...clean, email: clean.email || null });
  },
  async update(id: string, input: CustomerUpdateInput) {
    const { repo: r, ctx } = await repo(); assertWritable(ctx);
    return r.update(id, validate(customerUpdateSchema, input));
  },
  async remove(id: string) { const { repo: r, ctx } = await repo(); assertWritable(ctx); return r.remove(id); },
};
