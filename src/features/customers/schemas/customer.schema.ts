import { z } from "zod";
export const customerCreateSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  contact_name: z.string().max(200).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().email("Invalid email").optional().nullable().or(z.literal("")),
  address: z.string().max(500).optional().nullable(),
  tax_id: z.string().max(50).optional().nullable(),
  credit_limit: z.number().nonnegative().default(0),
  payment_terms_days: z.number().int().min(0).max(365).default(0),
  opening_balance: z.number().default(0),
});
export const customerUpdateSchema = customerCreateSchema.partial();
export type CustomerCreateInput = z.infer<typeof customerCreateSchema>;
export type CustomerUpdateInput = z.infer<typeof customerUpdateSchema>;
