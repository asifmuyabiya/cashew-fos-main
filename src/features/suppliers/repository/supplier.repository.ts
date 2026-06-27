import { BaseRepository } from "@/lib/db/base-repository";
import type { Supplier } from "@/lib/db/models";

export class SupplierRepository extends BaseRepository<"suppliers", Supplier> {
  protected readonly table = "suppliers" as const;
  protected readonly options = { softDelete: true, searchColumns: ["name", "phone", "email", "tax_id"], defaultSort: { column: "name", dir: "asc" as const } };
}
