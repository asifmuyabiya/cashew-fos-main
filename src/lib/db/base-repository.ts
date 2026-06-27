import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import type { ListParams, Paginated } from "./models";
import { mapPostgresError } from "@/lib/errors/map-postgres-error";
import { AppError, ErrorCode } from "@/lib/errors/app-error";
import type { AuthContext } from "@/lib/auth/context";

type DB = SupabaseClient<Database>;
interface RepoOptions { softDelete?: boolean; searchColumns?: string[]; defaultSort?: { column: string; dir: "asc" | "desc" }; }

export abstract class BaseRepository<
  TName extends keyof Database["public"]["Tables"],
  TRow = Database["public"]["Tables"][TName]["Row"],
  TInsert = Database["public"]["Tables"][TName]["Insert"],
  TUpdate = Database["public"]["Tables"][TName]["Update"]
> {
  protected abstract readonly table: TName;
  protected readonly options: RepoOptions = {};
  constructor(protected readonly db: DB, protected readonly ctx: AuthContext) {}

  async findById(id: string): Promise<TRow> {
    let q = this.db.from(this.table as string).select("*").eq("id", id).eq("tenant_id", this.ctx.tenantId);
    if (this.options.softDelete) q = q.is("deleted_at", null);
    const { data, error } = await q.single();
    if (error) throw mapPostgresError(error, String(this.table));
    return data as TRow;
  }

  async list(params: ListParams = {}): Promise<Paginated<TRow>> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
    const from = (page - 1) * pageSize; const to = from + pageSize - 1;
    let q = this.db.from(this.table as string).select("*", { count: "exact" }).eq("tenant_id", this.ctx.tenantId);
    if (this.options.softDelete && !params.includeDeleted) q = q.is("deleted_at", null);
    if (params.search && this.options.searchColumns?.length) {
      q = q.or(this.options.searchColumns.map((c) => `${c}.ilike.%${params.search}%`).join(","));
    }
    const sort = params.sortBy ? { column: params.sortBy, dir: params.sortDir ?? "asc" as const } : this.options.defaultSort ?? { column: "created_at", dir: "desc" as const };
    q = q.order(sort.column, { ascending: sort.dir === "asc" }).range(from, to);
    const { data, error, count } = await q;
    if (error) throw mapPostgresError(error, String(this.table));
    const total = count ?? 0;
    return { data: (data ?? []) as TRow[], total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async create(input: Omit<TInsert, "tenant_id">): Promise<TRow> {
    const payload = { ...input, tenant_id: this.ctx.tenantId } as TInsert;
    const { data, error } = await this.db.from(this.table as string).insert(payload as never).select("*").single();
    if (error) throw mapPostgresError(error, String(this.table));
    return data as TRow;
  }

  async update(id: string, input: TUpdate): Promise<TRow> {
    const { data, error } = await this.db.from(this.table as string).update(input as never).eq("id", id).eq("tenant_id", this.ctx.tenantId).select("*").single();
    if (error) throw mapPostgresError(error, String(this.table));
    if (!data) throw new AppError(ErrorCode.NOT_FOUND, `${String(this.table)} not found`);
    return data as TRow;
  }

  async remove(id: string): Promise<void> {
    if (this.options.softDelete) {
      const { error } = await this.db.from(this.table as string).update({ deleted_at: new Date().toISOString() } as never).eq("id", id).eq("tenant_id", this.ctx.tenantId);
      if (error) throw mapPostgresError(error, String(this.table));
      return;
    }
    const { error } = await this.db.from(this.table as string).delete().eq("id", id).eq("tenant_id", this.ctx.tenantId);
    if (error) throw mapPostgresError(error, String(this.table));
  }
}
