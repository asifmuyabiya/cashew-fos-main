import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { provisionTenant } from "@/features/auth/services/auth.service";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = searchParams.get("redirect") ?? "/dashboard";
  if (!code) return NextResponse.redirect(`${origin}/login?error=missing_code`);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  await provisionTenant({
    authUserId: data.user.id, email: data.user.email!,
    fullName: (data.user.user_metadata?.full_name as string) ?? (data.user.user_metadata?.name as string) ?? data.user.email!.split("@")[0],
  });
  return NextResponse.redirect(`${origin}${redirectTo}`);
}
