import { requireUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/common/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function NotesPage() {
  const ctx = await requireUser();
  const db = await createSupabaseServerClient();
  const { data: notes } = await db.from("notes").select("*").eq("tenant_id", ctx.tenantId).is("deleted_at", null).order("created_at", { ascending: false });
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Notes" description="Your business notes and observations" />
      <div className="grid gap-4 sm:grid-cols-2">
        {(notes ?? []).map((n) => (<div key={n.id} className="rounded-2xl border bg-card p-4">{n.title && <p className="font-medium">{n.title}</p>}<p className="mt-1 text-sm text-muted-foreground">{n.body}</p></div>))}
      </div>
    </div>
  );
}
