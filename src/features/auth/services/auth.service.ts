import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { env } from "@/config/env";
import { validate } from "@/lib/validation/validate";
import { AppError, ErrorCode } from "@/lib/errors/app-error";
import { loginSchema, registerSchema, forgotPasswordSchema, resetPasswordSchema, type LoginInput, type RegisterInput, type ForgotPasswordInput, type ResetPasswordInput } from "../schemas/auth.schema";

export const authService = {
  async signInWithPassword(input: LoginInput) {
    const { email, password } = validate(loginSchema, input);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new AppError(ErrorCode.UNAUTHORIZED, "Invalid email or password", { cause: error });
    return data.user;
  },
  async signUp(input: RegisterInput) {
    const { full_name, business_name, email, password } = validate(registerSchema, input);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${env.NEXT_PUBLIC_SITE_URL}/auth/callback`, data: { full_name } } });
    if (error || !data.user) throw new AppError(ErrorCode.CONFLICT, error?.message ?? "Could not create account", { cause: error });
    await provisionTenant({ authUserId: data.user.id, email, fullName: full_name, businessName: business_name });
    return data.user;
  },
  async getGoogleOAuthUrl(redirectTo?: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${env.NEXT_PUBLIC_SITE_URL}/auth/callback${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`, queryParams: { access_type: "offline", prompt: "consent" } } });
    if (error || !data.url) throw new AppError(ErrorCode.UNKNOWN, "Could not start Google sign-in", { cause: error });
    return data.url;
  },
  async requestPasswordReset(input: ForgotPasswordInput) {
    const { email } = validate(forgotPasswordSchema, input);
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${env.NEXT_PUBLIC_SITE_URL}/reset-password` });
    return true;
  },
  async updatePassword(input: ResetPasswordInput) {
    const { password } = validate(resetPasswordSchema, input);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new AppError(ErrorCode.VALIDATION, error.message, { cause: error });
    return true;
  },
  async signOut() {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return true;
  },
};

export async function provisionTenant(params: { authUserId: string; email: string; fullName: string; businessName?: string }) {
  const admin = createSupabaseAdminClient();
  const { data: existing } = await admin.from("tenant_members").select("tenant_id").eq("auth_user_id", params.authUserId).maybeSingle();
  if (existing) return existing.tenant_id;
  const { data: tenant, error: tErr } = await admin.from("tenants").insert({ name: params.businessName ?? `${params.fullName}'s Business` }).select("id").single();
  if (tErr || !tenant) throw new AppError(ErrorCode.DATABASE, "Failed to create tenant", { cause: tErr });
  const [{ error: uErr }, { error: mErr }] = await Promise.all([
    admin.from("users").insert({ auth_user_id: params.authUserId, tenant_id: tenant.id, email: params.email, full_name: params.fullName, status: "ACTIVE" }),
    admin.from("tenant_members").insert({ tenant_id: tenant.id, auth_user_id: params.authUserId, role: "OWNER" }),
  ]);
  if (uErr || mErr) throw new AppError(ErrorCode.DATABASE, "Failed to provision account", { cause: uErr ?? mErr });
  await seedTenantDefaults(admin, tenant.id);
  return tenant.id;
}

async function seedTenantDefaults(admin: ReturnType<typeof createSupabaseAdminClient>, tenantId: string) {
  await admin.from("accounts").insert([
    { tenant_id: tenantId, code: "1000", name: "Cash in Hand", type: "ASSET", subtype: "CASH" },
    { tenant_id: tenantId, code: "1010", name: "Bank Account", type: "ASSET", subtype: "BANK" },
    { tenant_id: tenantId, code: "1020", name: "Mobile Banking", type: "ASSET", subtype: "MOBILE" },
    { tenant_id: tenantId, code: "1200", name: "Inventory", type: "ASSET", subtype: "INVENTORY" },
    { tenant_id: tenantId, code: "1100", name: "Accounts Receivable", type: "ASSET", subtype: "AR" },
    { tenant_id: tenantId, code: "1300", name: "GST Receivable (Input)", type: "ASSET", subtype: "TAX_RECEIVABLE" },
    { tenant_id: tenantId, code: "2000", name: "Accounts Payable", type: "LIABILITY", subtype: "AP" },
    { tenant_id: tenantId, code: "2100", name: "GST Payable", type: "LIABILITY", subtype: "TAX_PAYABLE" },
    { tenant_id: tenantId, code: "3000", name: "Owner's Capital", type: "EQUITY" },
    { tenant_id: tenantId, code: "4000", name: "Sales Revenue", type: "INCOME" },
    { tenant_id: tenantId, code: "5000", name: "Cost of Goods Sold", type: "EXPENSE" },
  ]);
}
