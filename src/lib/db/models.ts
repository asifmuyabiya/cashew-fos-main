import type { Database } from "@/types/database.types";

export type Tables = Database["public"]["Tables"];
export type Row<T extends keyof Tables> = Tables[T]["Row"];
export type Insert<T extends keyof Tables> = Tables[T]["Insert"];
export type Update<T extends keyof Tables> = Tables[T]["Update"];

export type Tenant = Row<"tenants">;
export type User = Row<"users">;
export type Account = Row<"accounts">;
export type Category = Row<"categories">;
export type IncomeRecord = Row<"income_records">;
export type ExpenseRecord = Row<"expense_records">;
export type Customer = Row<"customers">;
export type Invoice = Row<"invoices">;
export type Receipt = Row<"receipts">;
export type Receivable = Row<"receivables">;
export type Supplier = Row<"suppliers">;
export type Bill = Row<"bills">;
export type Payment = Row<"payments">;
export type Payable = Row<"payables">;
export type Product = Row<"products">;
export type Warehouse = Row<"warehouses">;
export type StockLot = Row<"stock_lots">;
export type StockMovement = Row<"stock_movements">;
export type Reminder = Row<"reminders">;
export type DiaryEntry = Row<"diary_entries">;
export type Note = Row<"notes">;

export interface ListParams {
  page?: number; pageSize?: number; search?: string;
  sortBy?: string; sortDir?: "asc" | "desc"; includeDeleted?: boolean;
}
export interface Paginated<T> {
  data: T[]; total: number; page: number; pageSize: number; totalPages: number;
}
export type CustomerWithBalance = Customer & { outstanding_balance: number; overdue_count: number };
