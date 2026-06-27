import { NextResponse, type NextRequest } from "next/server";
import { runReminderScan } from "@/features/reminders/engine/generate";
import { env } from "@/config/env";
export async function POST(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await runReminderScan());
}
