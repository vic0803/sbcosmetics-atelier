import { Resend } from "resend";
import { prisma } from "./prisma";

const COOLDOWN_MS = 60_000; // 60 seconds per email
const IP_WINDOW_MS = 15 * 60_000; // 15 minutes
const IP_MAX_REQUESTS = 10;

const OTP_SEND_OBJECT_TYPE = "otp_send";
const OTP_ALERT_OBJECT_TYPE = "otp_alert";

export class OtpRateLimitError extends Error {
  readonly code: "COOLDOWN" | "IP_LIMIT" | "GLOBAL_DAILY_LIMIT";
  readonly retryAfterSeconds: number;

  constructor(
    code: "COOLDOWN" | "IP_LIMIT" | "GLOBAL_DAILY_LIMIT",
    message: string,
    retryAfterSeconds: number
  ) {
    super(message);
    this.name = "OtpRateLimitError";
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * Extract client IP preferring single-value trusted edge/proxy headers
 * (Cloudflare, Vercel, Nginx) before falling back to x-forwarded-for.
 */
export function extractClientIp(headers?: Headers | null): string {
  if (!headers) return "unknown";
  const trusted =
    headers.get("cf-connecting-ip") ||
    headers.get("x-vercel-forwarded-for") ||
    headers.get("x-real-ip");
  if (trusted) {
    const ip = trusted.split(",")[0]?.trim();
    if (ip) return ip;
  }
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const ip = forwarded.split(",")[0]?.trim();
    if (ip) return ip;
  }
  return "unknown";
}

async function sendGlobalCapAlert(
  todayKey: string,
  dailyCount: number,
  limit: number
): Promise<void> {
  const alreadyAlerted = await prisma.auditEvent.findFirst({
    where: {
      objectType: OTP_ALERT_OBJECT_TYPE,
      objectId: todayKey,
    },
    select: { id: true },
  });
  if (alreadyAlerted) return;

  await prisma.auditEvent.create({
    data: {
      objectType: OTP_ALERT_OBJECT_TYPE,
      objectId: todayKey,
      action: "daily_cap_reached",
      after: { dailyCount, limit },
    },
  });

  const alertEmail = process.env.OTP_ALERT_EMAIL || "sb.cosm@gmail.com";
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.RESEND_FROM_EMAIL || "Sophie Bilynska <noreply@sbcosmetics.ua>";

  console.error(
    `[OTP_ALERT] Global daily OTP cap reached: ${dailyCount}/${limit}. Check for email-bombing abuse.`
  );

  if (!apiKey) return;
  try {
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from,
      to: alertEmail,
      subject: `[ALERT] Sophie Bilynska OTP daily cap reached (${dailyCount}/${limit})`,
      text: `The global daily OTP send limit (${limit}) was reached today (${dailyCount} requests). Further OTP sends are blocked until UTC midnight.`,
    });
  } catch (err) {
    console.error("[OTP_ALERT] Failed to dispatch alert email:", err);
  }
}

/**
 * Read-only PostgreSQL-backed rate limit check.
 * Call before Better Auth generates/overwrites a verification code so
 * rejected requests return HTTP 429 without invalidating an active OTP.
 */
export async function checkOtpSendRateLimit(params: {
  email: string;
  ip?: string | null;
}): Promise<void> {
  const now = Date.now();
  const normalizedEmail = params.email.trim().toLowerCase();
  const ipKey = (params.ip || "unknown").trim();

  // 1. Per-email 60s cooldown
  const cooldownSince = new Date(now - COOLDOWN_MS);
  const recentEmailSend = await prisma.auditEvent.findFirst({
    where: {
      objectType: OTP_SEND_OBJECT_TYPE,
      objectId: normalizedEmail,
      createdAt: { gte: cooldownSince },
    },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  if (recentEmailSend) {
    const elapsedMs = now - recentEmailSend.createdAt.getTime();
    if (elapsedMs < COOLDOWN_MS) {
      const retryAfter = Math.max(1, Math.ceil((COOLDOWN_MS - elapsedMs) / 1000));
      throw new OtpRateLimitError(
        "COOLDOWN",
        `Please wait ${retryAfter}s before requesting another code.`,
        retryAfter
      );
    }
  }

  // 2. Per-IP sliding window
  const ipWindowSince = new Date(now - IP_WINDOW_MS);
  const recentIpSends = await prisma.auditEvent.findMany({
    where: {
      actorId: ipKey,
      objectType: OTP_SEND_OBJECT_TYPE,
      createdAt: { gte: ipWindowSince },
    },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
    take: IP_MAX_REQUESTS,
  });

  if (recentIpSends.length >= IP_MAX_REQUESTS) {
    const oldestMs = recentIpSends[0]?.createdAt.getTime() ?? now;
    const retryAfter = Math.max(
      1,
      Math.ceil((IP_WINDOW_MS - (now - oldestMs)) / 1000)
    );
    throw new OtpRateLimitError(
      "IP_LIMIT",
      "Too many verification requests from this IP. Please try again later.",
      retryAfter
    );
  }

  // 3. Global daily cap with team alert
  const globalLimit = Number(process.env.OTP_DAILY_GLOBAL_LIMIT || "500");
  const todayKey = new Date(now).toISOString().slice(0, 10);
  const utcMidnight = new Date(`${todayKey}T00:00:00.000Z`);
  const dailyCount = await prisma.auditEvent.count({
    where: {
      objectType: OTP_SEND_OBJECT_TYPE,
      createdAt: { gte: utcMidnight },
    },
  });

  if (dailyCount >= globalLimit) {
    void sendGlobalCapAlert(todayKey, dailyCount, globalLimit);
    throw new OtpRateLimitError(
      "GLOBAL_DAILY_LIMIT",
      "Verification service is temporarily unavailable. Please try again later.",
      3600
    );
  }
}

/**
 * Enforced directly on the actual server OTP send path so neither HTTP endpoints
 * nor direct `auth.api.*` calls can bypass abuse protection.
 */
export async function enforceOtpSendRateLimit(params: {
  email: string;
  ip?: string | null;
}): Promise<void> {
  await checkOtpSendRateLimit(params);

  const normalizedEmail = params.email.trim().toLowerCase();
  const ipKey = (params.ip || "unknown").trim();

  await prisma.auditEvent.create({
    data: {
      objectType: OTP_SEND_OBJECT_TYPE,
      objectId: normalizedEmail,
      actorId: ipKey,
      action: "sent",
    },
  });
}
