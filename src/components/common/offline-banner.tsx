"use client";
import { useOfflineStore } from "@/stores/offline-store";
export function OfflineBanner() {
  const { isOnline, pendingCount } = useOfflineStore();
  if (isOnline && pendingCount === 0) return null;
  return (
    <div className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-500 px-4 py-1.5 text-center text-xs font-medium text-white">
      {!isOnline ? <span>Offline \u2014 changes are saved locally and will sync automatically.</span> : <span>Syncing {pendingCount} pending change(s)\u2026</span>}
    </div>
  );
}
