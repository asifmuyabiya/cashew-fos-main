import { initializeApp, getApps, cert, type App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { env } from "@/config/env";

let app: App | undefined;
function getApp(): App {
  if (!app) {
    app = getApps()[0] ?? initializeApp({
      credential: cert({ projectId: env.FIREBASE_PROJECT_ID, clientEmail: env.FIREBASE_CLIENT_EMAIL, privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n") }),
    });
  }
  return app;
}

export async function sendPush(token: string, payload: { title: string; body: string; data?: Record<string, string> }) {
  try {
    await getMessaging(getApp()).send({ token, notification: { title: payload.title, body: payload.body }, data: payload.data, webpush: { fcmOptions: { link: "/reminders" } } });
    return { ok: true as const };
  } catch (e: unknown) {
    const code = (e as { code?: string }).code ?? "";
    const invalid = code.includes("registration-token-not-registered") || code.includes("invalid-registration-token");
    return { ok: false as const, invalidToken: invalid, error: String(e) };
  }
}
