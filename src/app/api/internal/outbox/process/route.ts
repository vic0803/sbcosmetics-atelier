import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.INTERNAL_CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  const authHeader = request.headers.get("authorization") ?? "";
  const hashA = crypto.createHash("sha256").update(authHeader).digest();
  const hashB = crypto.createHash("sha256").update(`Bearer ${secret}`).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function POST(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await processPendingOutboxEvents(50);
  return NextResponse.json({ ok: true, ...summary });
}
