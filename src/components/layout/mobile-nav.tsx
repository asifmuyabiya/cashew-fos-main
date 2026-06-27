"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Wallet, Plus, Package, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const items = [
  { href: "/dashboard", icon: Home, label: "Home" },
  { href: "/personal/expenses", icon: Wallet, label: "Money" },
  { href: "/invoices/new", icon: Plus, label: "Add", primary: true },
  { href: "/inventory/products", icon: Package, label: "Stock" },
  { href: "/settings", icon: MoreHorizontal, label: "More" },
];

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t bg-background sm:hidden">
      {items.map((item) => {
        const active = pathname === item.href; const Icon = item.icon;
        if (item.primary) return (
          <Link key={item.href} href={item.href} className="flex h-12 w-12 -translate-y-3 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg"><Icon className="h-6 w-6" /></Link>
        );
        return (
          <Link key={item.href} href={item.href} className={cn("flex flex-col items-center gap-0.5 text-[10px]", active ? "text-primary" : "text-muted-foreground")}><Icon className="h-5 w-5" />{item.label}</Link>
        );
      })}
    </nav>
  );
}
