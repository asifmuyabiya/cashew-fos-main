import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";

const TABLES = ["customers","suppliers","products","invoices","invoice_lines","bills","bill_lines","receipts","payments","stock_lots","stock_movements","income_records","expense_records","journal_entries","journal_lines","notes"];

export async function GET(_req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    const db = await createSupabaseServerClient();
    const dump: Record<string, unknown> = { exportedAt: new Date().toISOString(), tenantId: ctx.tenantId };
    for (const t of TABLES) { const { data } = await db.from(t).select("*").eq("tenant_id", ctx.tenantId); dump[t] = data ?? []; }
    return new NextResponse(JSON.stringify(dump, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="cashew-fos-backup-${Date.now()}.json"` } });
  } catch { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
}
