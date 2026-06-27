import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";

export async function POST(request: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    const { token, deviceId } = await request.json();
    if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });
    const db = await createSupabaseServerClient();
    const { error } = await db.from("push_subscriptions").upsert({ tenant_id: ctx.tenantId, user_id: ctx.userId, endpoint: token, p256dh_key: "fcm", auth_key: "fcm", device_id: deviceId ?? null }, { onConflict: "user_id,endpoint" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}
