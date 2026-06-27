"use client";
import { useEffect } from "react";
import { useOfflineStore } from "@/stores/offline-store";
import { registerSyncListener } from "@/lib/offline/register-sync-listener";
import { flushQueue } from "@/lib/offline/sync";
import { pendingCount } from "@/lib/offline/queue";

export function OfflineProvider() {
  const { setOnline, setPending, setSynced } = useOfflineStore();
  useEffect(() => {
    registerSyncListener();
    setOnline(navigator.onLine);
    const refresh = async () => setPending(await pendingCount());
    void refresh();
    const onOnline = async () => { setOnline(true); const { synced } = await flushQueue(); if (synced) setSynced(); await refresh(); };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline); window.addEventListener("offline", onOffline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, [setOnline, setPending, setSynced]);
  return null;
}
