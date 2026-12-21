import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  GUEST_CART_COOKIE,
  getGuestToken,
  getOrCreateGuestToken,
  getServerSession,
} from "@/lib/server-session";

const ritualSchema = z.object({
  quizVersion: z.string().trim().max(24).default("v1"),
  answers: z.record(z.string(), z.unknown()),
  resultSnapshot: z.record(z.string(), z.unknown()).optional(),
});

export async function GET() {
  const session = await getServerSession();
  if (session?.user) {
    const ritual = await prisma.ritualProfile.findUnique({
      where: { userId: session.user.id },
    });
    return NextResponse.json({
      ritual: ritual
        ? {
            quizVersion: ritual.quizVersion,
            answers: ritual.answersJson,
            resultSnapshot: ritual.resultSnapshot,
            updatedAt: ritual.updatedAt,
          }
        : null,
    });
  }

  const guestToken = await getGuestToken();
  if (!guestToken) {
    return NextResponse.json({ ritual: null });
  }

  const ritual = await prisma.ritualProfile.findUnique({
    where: { guestToken },
  });

  return NextResponse.json({
    ritual: ritual
      ? {
          quizVersion: ritual.quizVersion,
          answers: ritual.answersJson,
          resultSnapshot: ritual.resultSnapshot,
          updatedAt: ritual.updatedAt,
        }
      : null,
  });
}

export async function PUT(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ritualSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const session = await getServerSession();
  const answersJson = parsed.data.answers as Prisma.InputJsonValue;
  const resultSnapshot = parsed.data.resultSnapshot
    ? (parsed.data.resultSnapshot as Prisma.InputJsonValue)
    : undefined;

  if (session?.user) {
    const saved = await prisma.ritualProfile.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        quizVersion: parsed.data.quizVersion,
        answersJson,
        ...(resultSnapshot ? { resultSnapshot } : {}),
      },
      update: {
        quizVersion: parsed.data.quizVersion,
        answersJson,
        ...(resultSnapshot ? { resultSnapshot } : {}),
      },
    });
    return NextResponse.json({ ok: true, updatedAt: saved.updatedAt });
  }

  const { token, isNew } = await getOrCreateGuestToken();
  const saved = await prisma.ritualProfile.upsert({
    where: { guestToken: token },
    create: {
      guestToken: token,
      quizVersion: parsed.data.quizVersion,
      answersJson,
      ...(resultSnapshot ? { resultSnapshot } : {}),
    },
    update: {
      quizVersion: parsed.data.quizVersion,
      answersJson,
      ...(resultSnapshot ? { resultSnapshot } : {}),
    },
  });

  const response = NextResponse.json({ ok: true, updatedAt: saved.updatedAt });
  if (isNew) {
    response.cookies.set(GUEST_CART_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}
