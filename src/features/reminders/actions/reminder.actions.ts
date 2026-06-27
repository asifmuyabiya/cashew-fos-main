"use server";
import { revalidatePath } from "next/cache";
import { reminderService } from "../services/reminder.service";
import { ok, fail } from "@/lib/errors/result";

export async function snoozeReminderAction(id: string, until: string) {
  try { await reminderService.snooze(id, until); revalidatePath("/reminders"); return ok(null); } catch (e) { return fail(e); }
}
export async function setReminderStatusAction(id: string, status: "DISMISSED" | "DONE") {
  try { await reminderService.setStatus(id, status); revalidatePath("/reminders"); return ok(null); } catch (e) { return fail(e); }
}
