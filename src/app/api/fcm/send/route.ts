import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPush } from "@/lib/fcm/admin";
import { requireAuthContext } from "@/lib/auth/context";

// Manual push trigger (e.g. test). Tenant-scoped via auth context.
export async function POST(request: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    const { title, body } = await request.json();
    const admin = createSupabaseAdminClient();
    const { data: subs } = await admin.from("push_subscriptions").select("endpoint").eq("tenant_id", ctx.tenantId).eq("user_id", ctx.userId);
    let sent = 0;
    for (const s of subs ?? []) { const r = await sendPush(s.endpoint, { title: title ?? "Cashew FOS", body: body ?? "" }); if (r.ok) sent++; }
    return NextResponse.json({ ok: true, sent });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}
