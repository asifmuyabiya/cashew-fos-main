import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DiaryPage() {
  const ctx = await requireUser();
  const db = await createSupabaseServerClient();
  const { data } = await db.from("diary_entries").select("*").eq("tenant_id", ctx.tenantId).order("entry_date", { ascending: false }).limit(60);
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <PageHeader title="Daily Diary" description="Cash position and daily observations" />
      <div className="space-y-2">{(data ?? []).map((d) => (<div key={d.id} className="rounded-2xl border bg-card p-4"><p className="text-sm font-medium">{d.entry_date}</p><p className="text-sm text-muted-foreground">{d.summary ?? d.body}</p></div>))}</div>
    </div>
  );
}
