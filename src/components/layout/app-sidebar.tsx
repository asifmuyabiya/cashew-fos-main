"use client";
import Link from "next/link";
import type { RoleType } from "@/lib/auth/rbac";

const nav = [
  ["Dashboard", "/dashboard"], ["Income", "/personal/income"], ["Expenses", "/personal/expenses"],
  ["Budget", "/personal/budget"], ["Customers", "/customers"], ["Invoices", "/invoices"],
  ["Receivables", "/receivables"], ["Suppliers", "/suppliers"], ["Bills", "/bills"],
  ["Payables", "/payables"], ["Inventory", "/inventory/products"], ["Reminders", "/reminders"],
  ["Diary", "/diary"], ["Notes", "/notes"], ["Reports", "/reports"], ["Settings", "/settings"],
];

export function AppSidebar({ role }: { role: RoleType }) {
  return (
    <aside className="hidden w-56 shrink-0 border-r bg-card p-3 md:block">
      <div className="mb-4 px-2 text-lg font-semibold">Cashew FOS</div>
      <nav className="space-y-0.5">
        {nav.map(([label, href]) => (
          <Link key={href} href={href} className="block rounded-md px-3 py-2 text-sm hover:bg-muted/40">{label}</Link>
        ))}
      </nav>
      <div className="mt-4 px-3 text-xs text-muted-foreground">Role: {role}</div>
    </aside>
  );
}
