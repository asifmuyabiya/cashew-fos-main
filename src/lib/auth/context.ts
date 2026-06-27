import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppError, ErrorCode } from "@/lib/errors/app-error";

export interface AuthContext {
  authUserId: string;
  userId: string;
  tenantId: string;
  role: "OWNER" | "ACCOUNTANT" | "STAFF" | "READONLY";
}

export async function requireAuthContext(): Promise<AuthContext> {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new AppError(ErrorCode.UNAUTHORIZED, "Authentication required");

  const { data: membership, error: mErr } = await supabase
    .from("tenant_members").select("tenant_id, role").eq("auth_user_id", user.id).limit(1).single();
  if (mErr || !membership) throw new AppError(ErrorCode.FORBIDDEN, "No tenant membership found");

  const { data: appUser } = await supabase
    .from("users").select("id").eq("auth_user_id", user.id).eq("tenant_id", membership.tenant_id).single();

  return {
    authUserId: user.id,
    userId: appUser?.id ?? user.id,
    tenantId: membership.tenant_id,
    role: membership.role as AuthContext["role"],
  };
}

export function assertWritable(ctx: AuthContext): void {
  if (ctx.role === "READONLY") throw new AppError(ErrorCode.FORBIDDEN, "Read-only role cannot modify data");
}
