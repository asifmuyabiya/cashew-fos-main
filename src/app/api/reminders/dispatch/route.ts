import { NextResponse, type NextRequest } from "next/server";
import { runReminderDispatch } from "@/features/reminders/engine/dispatch";
import { env } from "@/config/env";
export async function POST(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await runReminderDispatch());
}
