"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext, assertWritable } from "@/lib/auth/context";
import { ProductRepository, StockMovementRepository } from "../repository/inventory.repository";
import { productCreateSchema, stockMovementSchema, type ProductCreateInput, type StockMovementInput } from "../schemas/inventory.schema";
import { validate } from "@/lib/validation/validate";
import { AppError, ErrorCode } from "@/lib/errors/app-error";

async function ctxRepos() {
  const ctx = await requireAuthContext();
  const db = await createSupabaseServerClient();
  return { ctx, products: new ProductRepository(db, ctx), movements: new StockMovementRepository(db, ctx) };
}

export const inventoryService = {
  async createProduct(input: ProductCreateInput) {
    const { products, ctx } = await ctxRepos(); assertWritable(ctx);
    return products.create(validate(productCreateSchema, input));
  },
  async recordMovement(input: StockMovementInput) {
    const { movements, ctx } = await ctxRepos(); assertWritable(ctx);
    const clean = validate(stockMovementSchema, input);
    if (clean.movement_type === "TRANSFER" && !clean.to_warehouse_id)
      throw new AppError(ErrorCode.VALIDATION, "Transfer requires a destination warehouse", { details: { to_warehouse_id: ["Required for transfers"] } });
    if (["OUT", "TRANSFER"].includes(clean.movement_type) && clean.quantity_kg <= 0)
      throw new AppError(ErrorCode.VALIDATION, "Outbound quantity must be positive");
    return movements.record(clean);
  },
  async stockSummary() {
    const { products } = await ctxRepos();
    const levels = await products.stockLevels();
    const all = await products.list({ pageSize: 100 });
    return all.data.map((p) => {
      const lvl = levels.get(p.id) ?? { qty: 0, value: 0 };
      return { ...p, quantity_kg: lvl.qty, inventory_value: lvl.value, is_low_stock: lvl.qty <= Number(p.reorder_level) };
    });
  },
};
