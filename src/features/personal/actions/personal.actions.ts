"use server";
import { revalidatePath } from "next/cache";
import { incomeService } from "../services/income.service";
import { expenseService } from "../services/expense.service";
import { ok, fail } from "@/lib/errors/result";

export async function createIncomeAction(input: Parameters<typeof incomeService.create>[0]) {
  try { const d = await incomeService.create(input); revalidatePath("/personal/income"); revalidatePath("/dashboard"); return ok(d); } catch (e) { return fail(e); }
}
export async function createExpenseAction(input: Parameters<typeof expenseService.create>[0]) {
  try { const d = await expenseService.create(input); revalidatePath("/personal/expenses"); revalidatePath("/dashboard"); return ok(d); } catch (e) { return fail(e); }
}
