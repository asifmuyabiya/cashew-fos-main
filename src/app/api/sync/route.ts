import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { incomeService } from "@/features/personal/services/income.service";
import { expenseService } from "@/features/personal/services/expense.service";
import { inventoryService } from "@/features/inventory/services/inventory.service";

const HANDLERS: Record<string, Record<string, (p: never) => Promise<unknown>>> = {
  income: { CREATE: (p) => incomeService.create(p) },
  expense: { CREATE: (p) => expenseService.create(p) },
  stock_movement: { CREATE: (p) => inventoryService.recordMovement(p) },
};

export async function POST(request: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    const idempotencyKey = request.headers.get("Idempotency-Key");
    if (!idempotencyKey) return NextResponse.json({ error: "Missing Idempotency-Key" }, { status: 400 });
    const db = await createSupabaseServerClient();
    const { data: existing } = await db.from("sync_log").select("id").eq("tenant_id", ctx.tenantId).eq("idempotency_key", idempotencyKey).maybeSingle();
    if (existing) return NextResponse.json({ ok: true, duplicate: true }, { status: 409 });
    const { entity, operation, payload } = await request.json();
    const handler = HANDLERS[entity]?.[operation];
    if (!handler) return NextResponse.json({ error: "Unsupported mutation" }, { status: 422 });
    const result = await handler(payload as never);
    await db.from("sync_log").insert({ tenant_id: ctx.tenantId, user_id: ctx.userId, device_id: request.headers.get("X-Device-Id") ?? "unknown", idempotency_key: idempotencyKey, entity_type: entity, operation, status: "APPLIED" });
    return NextResponse.json({ ok: true, data: result });
  } catch (e) {
    return NextResponse.json({ error: "Sync failed", detail: String(e) }, { status: 500 });
  }
}
