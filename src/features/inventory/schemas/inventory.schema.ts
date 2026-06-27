import { z } from "zod";
export const productCreateSchema = z.object({
  sku: z.string().min(1).max(50), name: z.string().min(1).max(200),
  grade: z.string().max(20).optional().nullable(),
  category: z.enum(["RCN", "KERNEL", "BYPRODUCT", "PACKAGING"]).default("KERNEL"),
  reorder_level: z.number().nonnegative().default(0),
  valuation_method: z.enum(["WAC", "FIFO"]).default("WAC"),
});
export const stockMovementSchema = z.object({
  product_id: z.string().uuid(), warehouse_id: z.string().uuid(),
  lot_id: z.string().uuid().optional().nullable(),
  movement_type: z.enum(["IN", "OUT", "TRANSFER", "ADJUSTMENT"]),
  quantity_kg: z.number().refine((v) => v !== 0, "Quantity cannot be zero"),
  unit_cost: z.number().nonnegative().default(0),
  reference_type: z.string().optional().nullable(),
  reference_id: z.string().uuid().optional().nullable(),
  to_warehouse_id: z.string().uuid().optional().nullable(),
  reason: z.string().max(500).optional().nullable(),
  moved_on: z.string(),
});
export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type StockMovementInput = z.infer<typeof stockMovementSchema>;
