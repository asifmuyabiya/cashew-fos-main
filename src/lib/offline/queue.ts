import { offlineDB, type QueuedMutation } from "./db";

export async function enqueueMutation(entity: string, operation: QueuedMutation["operation"], payload: unknown): Promise<string> {
  const idempotencyKey = crypto.randomUUID();
  await offlineDB.mutations.add({ idempotencyKey, entity, operation, payload, createdAt: Date.now(), attempts: 0, status: "PENDING" });
  if ("serviceWorker" in navigator && "SyncManager" in window) {
    const reg = await navigator.serviceWorker.ready;
    await (reg as ServiceWorkerRegistration & { sync: { register: (t: string) => Promise<void> } }).sync.register("sync-mutations").catch(() => void 0);
  }
  return idempotencyKey;
}
export async function pendingCount(): Promise<number> {
  return offlineDB.mutations.where("status").notEqual("FAILED").count();
}
