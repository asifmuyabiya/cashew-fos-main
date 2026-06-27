"use client";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault(); setDeferred(e as BeforeInstallPromptEvent);
      if (!sessionStorage.getItem("install-dismissed")) setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  if (!visible || !deferred) return null;
  return (
    <div className="fixed inset-x-4 bottom-20 z-50 flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-lg sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-sm">
      <div className="text-sm"><p className="font-medium">Install Cashew FOS</p><p className="text-muted-foreground">Add to your home screen for offline access.</p></div>
      <div className="flex shrink-0 gap-2">
        <button className="text-sm" onClick={() => { sessionStorage.setItem("install-dismissed", "1"); setVisible(false); }}>Later</button>
        <button className="rounded-md bg-primary px-3 py-1 text-sm text-primary-foreground" onClick={async () => { await deferred.prompt(); await deferred.userChoice; setVisible(false); }}>Install</button>
      </div>
    </div>
  );
}
