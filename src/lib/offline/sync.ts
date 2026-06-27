import { offlineDB } from "./db";
const MAX_ATTEMPTS = 5;

export async function flushQueue(): Promise<{ synced: number; failed: number }> {
  const pending = await offlineDB.mutations.where("status").anyOf("PENDING", "SYNCING").sortBy("createdAt");
  let synced = 0, failed = 0;
  for (const m of pending) {
    await offlineDB.mutations.update(m.id!, { status: "SYNCING" });
    try {
      const res = await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": m.idempotencyKey }, body: JSON.stringify({ entity: m.entity, operation: m.operation, payload: m.payload }) });
      if (res.ok || res.status === 409) { await offlineDB.mutations.delete(m.id!); synced++; }
      else throw new Error(`Server responded ${res.status}`);
    } catch (e) {
      const attempts = m.attempts + 1;
      await offlineDB.mutations.update(m.id!, { attempts, status: attempts >= MAX_ATTEMPTS ? "FAILED" : "PENDING", error: String(e) });
      failed++;
    }
  }
  return { synced, failed };
}
