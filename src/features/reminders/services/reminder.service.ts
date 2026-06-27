"use server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext, assertWritable } from "@/lib/auth/context";
import { validate } from "@/lib/validation/validate";
import { AppError, ErrorCode } from "@/lib/errors/app-error";
import { z } from "zod";

const customReminderSchema = z.object({
  title: z.string().min(1).max(200), message: z.string().max(1000).optional().nullable(),
  remind_at: z.string(),
  recurrence: z.object({ freq: z.enum(["DAILY", "WEEKLY", "MONTHLY"]), interval: z.number().int().positive().optional(), dayOfWeek: z.number().int().min(0).max(6).optional(), dayOfMonth: z.number().int().min(1).max(31).optional(), until: z.string().optional().nullable() }).optional().nullable(),
  channels: z.array(z.enum(["PUSH", "EMAIL", "SMS"])).default(["PUSH"]),
});

export const reminderService = {
  async list() {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const { data, error } = await db.from("reminders").select("*").eq("tenant_id", ctx.tenantId).in("status", ["PENDING", "SNOOZED", "SENT"]).order("remind_at", { ascending: true });
    if (error) throw new AppError(ErrorCode.DATABASE, "Failed to load reminders", { cause: error });
    return data;
  },
  async createCustom(input: z.infer<typeof customReminderSchema>) {
    const ctx = await requireAuthContext(); assertWritable(ctx);
    const clean = validate(customReminderSchema, input);
    const db = await createSupabaseServerClient();
    const { data, error } = await db.from("reminders").insert({ tenant_id: ctx.tenantId, user_id: ctx.userId, reminder_type: "CUSTOM", natural_key: `CUSTOM:${crypto.randomUUID()}`, ...clean, status: "PENDING" }).select("*").single();
    if (error) throw new AppError(ErrorCode.DATABASE, "Failed to create reminder", { cause: error });
    return data;
  },
  async snooze(id: string, until: string) {
    const ctx = await requireAuthContext(); assertWritable(ctx);
    const db = await createSupabaseServerClient();
    const { error } = await db.from("reminders").update({ status: "SNOOZED", snoozed_until: until, remind_at: until }).eq("id", id).eq("tenant_id", ctx.tenantId);
    if (error) throw new AppError(ErrorCode.DATABASE, "Failed to snooze", { cause: error });
    return true;
  },
  async setStatus(id: string, status: "DISMISSED" | "DONE") {
    const ctx = await requireAuthContext(); assertWritable(ctx);
    const db = await createSupabaseServerClient();
    const { error } = await db.from("reminders").update({ status }).eq("id", id).eq("tenant_id", ctx.tenantId);
    if (error) throw new AppError(ErrorCode.DATABASE, "Failed to update", { cause: error });
    return true;
  },
};
