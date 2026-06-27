import { cn } from "@/lib/utils/cn";
export function MoneyDisplay({ amount, currency = "INR", className, signed = false }: { amount: number | string; currency?: string; className?: string; signed?: boolean }) {
  const value = Number(amount);
  const formatted = new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(Math.abs(value));
  const sign = signed && value !== 0 ? (value > 0 ? "+" : "\u2212") : value < 0 ? "\u2212" : "";
  return <span className={cn("tabular-nums", className)}>{sign}{formatted}</span>;
}
