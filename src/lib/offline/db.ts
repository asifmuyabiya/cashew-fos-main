import Dexie, { type Table } from "dexie";

export interface QueuedMutation {
  id?: number; idempotencyKey: string; entity: string;
  operation: "CREATE" | "UPDATE" | "DELETE"; payload: unknown;
  createdAt: number; attempts: number; status: "PENDING" | "SYNCING" | "FAILED"; error?: string;
}
export interface CachedSnapshot { key: string; data: unknown; cachedAt: number; }

class OfflineDB extends Dexie {
  mutations!: Table<QueuedMutation, number>;
  snapshots!: Table<CachedSnapshot, string>;
  constructor() {
    super("cashew-fos-offline");
    this.version(1).stores({ mutations: "++id, idempotencyKey, entity, status, createdAt", snapshots: "key, cachedAt" });
  }
}
export const offlineDB = new OfflineDB();
