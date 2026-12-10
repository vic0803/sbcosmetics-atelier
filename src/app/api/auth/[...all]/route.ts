import { toNextJsHandler } from "better-auth/next-js";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  checkOtpSendRateLimit,
  extractClientIp,
  OtpRateLimitError,
} from "@/lib/otp-rate-limit";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

export async function POST(request: NextRequest) {
  if (request.nextUrl.pathname.endsWith("/email-otp/send-verification-otp")) {
    try {
      const body = (await request.clone().json().catch(() => null)) as {
        email?: unknown;
      } | null;
      const email = typeof body?.email === "string" ? body.email.trim() : "";
      if (email) {
        const ip = extractClientIp(request.headers);
        await checkOtpSendRateLimit({ email, ip });
      }
    } catch (err) {
      if (err instanceof OtpRateLimitError) {
        return NextResponse.json(
          {
            code: err.code,
            message: err.message,
            retryAfterSeconds: err.retryAfterSeconds,
          },
          {
            status: 429,
            headers: {
              "Retry-After": String(err.retryAfterSeconds),
            },
          }
        );
      }
      throw err;
    }
  }

  return handler.POST(request);
}
