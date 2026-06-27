"use client";
import { initializeApp, getApps } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";
import { env } from "@/config/env";

const firebaseConfig = {
  apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY, projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: env.NEXT_PUBLIC_FIREBASE_SENDER_ID, appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export async function requestPushPermission(): Promise<string | null> {
  if (!(await isSupported())) return null;
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return null;
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const messaging = getMessaging(app);
  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const token = await getToken(messaging, { vapidKey: env.NEXT_PUBLIC_FIREBASE_VAPID_KEY, serviceWorkerRegistration: registration });
  return token ?? null;
}

export async function onForegroundMessage(cb: (title: string, body: string) => void) {
  if (!(await isSupported())) return;
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  onMessage(getMessaging(app), (payload) => cb(payload.notification?.title ?? "Reminder", payload.notification?.body ?? ""));
}
