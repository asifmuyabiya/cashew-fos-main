import { cn } from "@/lib/utils/cn";
export function ProgressMeter({ value }: { value: number }) {
  const pct = Math.min(value, 100);
  const color = value > 100 ? "bg-rose-500" : value >= 80 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}
