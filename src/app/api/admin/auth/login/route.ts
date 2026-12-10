import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  logAuditEvent,
  verifyAdminCredentials,
} from "@/lib/admin-auth";

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_IP = 15;
const MAX_ATTEMPTS_PER_USER = 5;
const MAX_TRACKED_KEYS = 2000;

interface RateEntry {
  timestamps: number[];
}

const g = globalThis as unknown as {
  __sbAdminLoginRate?: Map<string, RateEntry>;
};
const rateStore = g.__sbAdminLoginRate ?? new Map<string, RateEntry>();
if (!g.__sbAdminLoginRate) g.__sbAdminLoginRate = rateStore;

function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const parts = fwd.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "unknown";
}

function checkRateLimit(key: string, max: number, now: number): { allowed: boolean; retryAfterSec: number } {
  const entry = rateStore.get(key);
  if (!entry) return { allowed: true, retryAfterSec: 0 };
  const recent = entry.timestamps.filter((t) => now - t < WINDOW_MS);
  if (recent.length === 0) {
    rateStore.delete(key);
    return { allowed: true, retryAfterSec: 0 };
  }
  entry.timestamps = recent;
  if (recent.length >= max) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailure(key: string, now: number): void {
  if (rateStore.size >= MAX_TRACKED_KEYS && !rateStore.has(key)) {
    const firstKey = rateStore.keys().next().value;
    if (firstKey) rateStore.delete(firstKey);
  }
  const entry = rateStore.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < WINDOW_MS);
  entry.timestamps.push(now);
  rateStore.set(key, entry);
}

export async function POST(request: Request) {
  const now = Date.now();
  const ip = getClientIp(request);

  const ipCheck = checkRateLimit(`ip:${ip}`, MAX_ATTEMPTS_PER_IP, now);
  if (!ipCheck.allowed) {
    return NextResponse.json(
      { error: "Забагато спроб входу. Спробуйте пізніше." },
      { status: 429, headers: { "Retry-After": String(ipCheck.retryAfterSec) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Введіть логін та пароль" },
      { status: 400 }
    );
  }

  const { username, password } = parsed.data;
  const userKey = `user:${username.toLowerCase()}`;
  const userCheck = checkRateLimit(userKey, MAX_ATTEMPTS_PER_USER, now);
  if (!userCheck.allowed) {
    return NextResponse.json(
      { error: "Забагато невдалих спроб. Спробуйте пізніше." },
      { status: 429, headers: { "Retry-After": String(userCheck.retryAfterSec) } }
    );
  }

  if (!verifyAdminCredentials(username, password)) {
    recordFailure(`ip:${ip}`, now);
    recordFailure(userKey, now);
    await logAuditEvent({
      actorId: "anonymous",
      objectType: "admin_session",
      objectId: username,
      action: "admin.login_failed",
      after: { ip },
    });
    return NextResponse.json(
      { error: "Невірний логін або пароль" },
      { status: 401 }
    );
  }

  rateStore.delete(userKey);
  const token = createAdminSessionToken(username);
  const response = NextResponse.json({ ok: true, username, role: "admin" });

  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  await logAuditEvent({
    actorId: `staff:${username}`,
    objectType: "admin_session",
    objectId: username,
    action: "admin.login",
  });

  return response;
}
