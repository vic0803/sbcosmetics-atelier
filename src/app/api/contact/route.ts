import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, hitRateLimit } from "@/lib/rate-limit";
import { contactFormSchema, extractFieldErrors } from "@/lib/validation";

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60_000;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = hitRateLimit(`contact:${ip}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);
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

  const parsed = contactFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_failed",
        fields: extractFieldErrors<"name" | "email" | "phone" | "message">(parsed.error),
      },
      { status: 400 }
    );
  }

  const rawLang =
    typeof body === "object" && body !== null && "lang" in body && body.lang === "en"
      ? "en"
      : "uk";

  try {
    const inquiry = await prisma.contactInquiry.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone || null,
        message: parsed.data.message,
        lang: rawLang,
      },
      select: { id: true, createdAt: true },
    });

    return NextResponse.json({ ok: true, id: inquiry.id }, { status: 201 });
  } catch (err) {
    console.error("[api/contact] Failed to save inquiry:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
