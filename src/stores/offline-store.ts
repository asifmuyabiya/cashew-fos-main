import { create } from "zustand";
interface OfflineState {
  isOnline: boolean; pendingCount: number; lastSyncedAt: number | null;
  setOnline: (v: boolean) => void; setPending: (n: number) => void; setSynced: () => void;
}
export const useOfflineStore = create<OfflineState>((set) => ({
  isOnline: true, pendingCount: 0, lastSyncedAt: null,
  setOnline: (isOnline) => set({ isOnline }),
  setPending: (pendingCount) => set({ pendingCount }),
  setSynced: () => set({ lastSyncedAt: Date.now(), pendingCount: 0 }),
}));
