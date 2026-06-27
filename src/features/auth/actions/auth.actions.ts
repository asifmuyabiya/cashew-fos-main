"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authService } from "../services/auth.service";
import { ok, fail, type Result } from "@/lib/errors/result";
import type { LoginInput, RegisterInput, ForgotPasswordInput, ResetPasswordInput } from "../schemas/auth.schema";

export async function loginAction(input: LoginInput, redirectTo = "/dashboard"): Promise<Result<{ redirectTo: string }>> {
  try { await authService.signInWithPassword(input); revalidatePath("/", "layout"); return ok({ redirectTo }); } catch (e) { return fail(e); }
}
export async function registerAction(input: RegisterInput): Promise<Result<{ email: string }>> {
  try { const u = await authService.signUp(input); return ok({ email: u.email! }); } catch (e) { return fail(e); }
}
export async function googleLoginAction(redirectTo?: string): Promise<Result<{ url: string }>> {
  try { const url = await authService.getGoogleOAuthUrl(redirectTo); return ok({ url }); } catch (e) { return fail(e); }
}
export async function forgotPasswordAction(input: ForgotPasswordInput): Promise<Result<null>> {
  try { await authService.requestPasswordReset(input); return ok(null); } catch (e) { return fail(e); }
}
export async function resetPasswordAction(input: ResetPasswordInput): Promise<Result<null>> {
  try { await authService.updatePassword(input); revalidatePath("/", "layout"); return ok(null); } catch (e) { return fail(e); }
}
export async function logoutAction(): Promise<void> {
  await authService.signOut(); redirect("/login");
}
