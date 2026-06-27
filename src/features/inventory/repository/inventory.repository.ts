import { BaseRepository } from "@/lib/db/base-repository";
import type { Product, StockMovement } from "@/lib/db/models";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";
import type { StockMovementInput } from "../schemas/inventory.schema";
import type { AuthContext } from "@/lib/auth/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export class ProductRepository extends BaseRepository<"products", Product> {
  protected readonly table = "products" as const;
  protected readonly options = { softDelete: true, searchColumns: ["sku", "name", "grade"], defaultSort: { column: "name", dir: "asc" as const } };

  async stockLevels() {
    const { data, error } = await this.db.from("stock_lots").select("product_id, remaining_qty_kg, unit_cost").eq("tenant_id", this.ctx.tenantId).gt("remaining_qty_kg", 0);
    if (error) throw mapPostgresError(error, "stock_lots");
    const map = new Map<string, { qty: number; value: number }>();
    for (const lot of data ?? []) {
      const cur = map.get(lot.product_id) ?? { qty: 0, value: 0 };
      cur.qty += Number(lot.remaining_qty_kg);
      cur.value += Number(lot.remaining_qty_kg) * Number(lot.unit_cost);
      map.set(lot.product_id, cur);
    }
    return map;
  }
}

export class StockMovementRepository {
  constructor(private readonly db: SupabaseClient<Database>, private readonly ctx: AuthContext) {}
  async record(input: StockMovementInput): Promise<StockMovement> {
    const { data, error } = await this.db.from("stock_movements").insert({ ...input, tenant_id: this.ctx.tenantId, created_by: this.ctx.userId } as never).select("*").single();
    if (error) throw mapPostgresError(error, "stock_movements");
    return data as StockMovement;
  }
}
