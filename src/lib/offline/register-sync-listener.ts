"use client";
import { flushQueue } from "./sync";
export function registerSyncListener() {
  if (typeof window === "undefined") return;
  navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.type === "FLUSH_QUEUE") void flushQueue(); });
  window.addEventListener("online", () => void flushQueue());
}
