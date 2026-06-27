import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ActivityPage() {
  const ctx = await requireUser();
  const db = await createSupabaseServerClient();
  const { data: logs } = await db.from("audit_logs").select("*").eq("tenant_id", ctx.tenantId).order("created_at", { ascending: false }).limit(100);
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <PageHeader title="Activity Log" description="Audit trail of all changes" />
      <div className="rounded-2xl border bg-card divide-y text-sm">{(logs ?? []).map((l) => (<div key={l.id} className="flex justify-between p-3"><span>{l.action} \u00b7 {l.entity_type}</span><span className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</span></div>))}</div>
    </div>
  );
}
