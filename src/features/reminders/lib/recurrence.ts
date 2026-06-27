export type Frequency = "DAILY" | "WEEKLY" | "MONTHLY";
export interface Recurrence {
  freq: Frequency; interval?: number; until?: string | null; dayOfWeek?: number; dayOfMonth?: number;
}

export function nextOccurrence(rec: Recurrence, from: Date): Date | null {
  const interval = rec.interval ?? 1; const next = new Date(from);
  switch (rec.freq) {
    case "DAILY": next.setDate(next.getDate() + interval); break;
    case "WEEKLY":
      next.setDate(next.getDate() + 7 * interval);
      if (rec.dayOfWeek != null) next.setDate(next.getDate() + ((rec.dayOfWeek - next.getDay() + 7) % 7));
      break;
    case "MONTHLY":
      next.setMonth(next.getMonth() + interval);
      if (rec.dayOfMonth != null) {
        const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
        next.setDate(Math.min(rec.dayOfMonth, lastDay));
      }
      break;
  }
  if (rec.until && next > new Date(rec.until)) return null;
  return next;
}

export function isRecurrence(value: unknown): value is Recurrence {
  return typeof value === "object" && value !== null && ["DAILY", "WEEKLY", "MONTHLY"].includes((value as Recurrence).freq);
}
