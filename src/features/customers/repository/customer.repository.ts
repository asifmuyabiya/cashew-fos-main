import { BaseRepository } from "@/lib/db/base-repository";
import type { Customer, CustomerWithBalance } from "@/lib/db/models";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";

export class CustomerRepository extends BaseRepository<"customers", Customer> {
  protected readonly table = "customers" as const;
  protected readonly options = { softDelete: true, searchColumns: ["name", "phone", "email", "tax_id"], defaultSort: { column: "name", dir: "asc" as const } };

  async findWithBalance(id: string): Promise<CustomerWithBalance> {
    const customer = await this.findById(id);
    const { data, error } = await this.db.from("receivables").select("balance, is_overdue").eq("tenant_id", this.ctx.tenantId).eq("customer_id", id).gt("balance", 0);
    if (error) throw mapPostgresError(error, "receivables");
    const outstanding = (data ?? []).reduce((s, r) => s + Number(r.balance), 0);
    const overdue = (data ?? []).filter((r) => r.is_overdue).length;
    return { ...customer, outstanding_balance: outstanding, overdue_count: overdue };
  }
}
