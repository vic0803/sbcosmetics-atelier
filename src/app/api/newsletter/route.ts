import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, hitRateLimit } from "@/lib/rate-limit";
import {
  emailFieldSchema,
  extractFieldErrors,
  newsletterFormSchema,
} from "@/lib/validation";

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 10 * 60_000;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = hitRateLimit(`newsletter:${ip}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = newsletterFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_failed",
        fields: extractFieldErrors<"email" | "name" | "consent">(parsed.error),
      },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const rawLang =
    typeof body === "object" && body !== null && "lang" in body && body.lang === "en"
      ? "en"
      : "uk";
  const rawSource =
    typeof body === "object" &&
    body !== null &&
    "source" in body &&
    typeof body.source === "string"
      ? body.source.trim().slice(0, 160) || null
      : null;

  try {
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, unsubscribedAt: true },
    });

    if (existing && !existing.unsubscribedAt) {
      return NextResponse.json({ ok: true, alreadySubscribed: true }, { status: 200 });
    }

    await prisma.newsletterSubscriber.upsert({
      where: { email: normalizedEmail },
      create: {
        email: normalizedEmail,
        name: parsed.data.name || null,
        lang: rawLang,
        source: rawSource,
      },
      update: {
        name: parsed.data.name || undefined,
        lang: rawLang,
        source: rawSource ?? undefined,
        unsubscribedAt: null,
      },
    });

    return NextResponse.json({ ok: true, alreadySubscribed: false }, { status: 201 });
  } catch (err) {
    console.error("[api/newsletter] Failed to subscribe:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const ip = getClientIp(request);
  const limit = hitRateLimit(`newsletter-del:${ip}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const rawEmail =
    typeof body === "object" && body !== null && "email" in body ? body.email : "";
  const parsed = emailFieldSchema.safeParse(rawEmail);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  try {
    await prisma.newsletterSubscriber.updateMany({
      where: { email: parsed.data.toLowerCase(), unsubscribedAt: null },
      data: { unsubscribedAt: new Date() },
    });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("[api/newsletter] Failed to unsubscribe:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
