"use client";
import { useEffect } from "react";
import { requestPushPermission, onForegroundMessage } from "@/lib/fcm/client";
import { toast } from "sonner";

export function FcmProvider() {
  useEffect(() => {
    (async () => {
      const token = await requestPushPermission();
      if (token) await fetch("/api/fcm/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, deviceId: navigator.userAgent.slice(0, 80) }) });
      await onForegroundMessage((title, body) => toast(title, { description: body }));
    })();
  }, []);
  return null;
}
