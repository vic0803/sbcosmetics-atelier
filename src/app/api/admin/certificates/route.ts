import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { hashCertificateCode } from "@/lib/server-session";

const createCertSchema = z.object({
  customCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v.toUpperCase() : "")),
  titleUk: z.string().trim().min(2).max(140).default("Подарунковий сертифікат Atelier"),
  titleEn: z.string().trim().min(2).max(140).default("Atelier Gift Certificate"),
  amountUah: z.number().int().positive().max(100000),
  expiresAt: z.string().min(4),
});

const patchCertSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["active", "voided"]),
});

function generateCertificateCode(): string {
  const part1 = crypto.randomBytes(2).toString("hex").toUpperCase();
  const part2 = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `SB-${part1}-${part2}`;
}

export async function GET() {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const certificates = await prisma.giftCertificate.findMany({
    include: {
      owner: { select: { email: true, name: true } },
      _count: { select: { transactions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    certificates: certificates.map((c) => ({
      id: c.id,
      codeLast4: c.codeLast4,
      titleUk: c.titleUk,
      titleEn: c.titleEn,
      initialAmountUah: Math.round(c.initialAmountMinor / 100),
      balanceUah: Math.round(c.balanceMinor / 100),
      status: c.status,
      ownerEmail: c.owner?.email ?? null,
      ownerName: c.owner?.name ?? null,
      transactionsCount: c._count.transactions,
      expiresAt: c.expiresAt.toISOString(),
      createdAt: c.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = createCertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const plainCode = data.customCode || generateCertificateCode();
  const codeHash = hashCertificateCode(plainCode);
  const codeLast4 = plainCode.slice(-4);
  const amountMinor = Math.round(data.amountUah * 100);
  const expiresAt = new Date(data.expiresAt);

  if (Number.isNaN(expiresAt.getTime())) {
    return NextResponse.json(
      { error: "Invalid expiration date" },
      { status: 400 }
    );
  }

  const existing = await prisma.giftCertificate.findUnique({
    where: { codeHash },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Certificate code "${plainCode}" already exists` },
      { status: 409 }
    );
  }

  const created = await prisma.giftCertificate.create({
    data: {
      codeHash,
      codeLast4,
      titleUk: data.titleUk,
      titleEn: data.titleEn,
      initialAmountMinor: amountMinor,
      balanceMinor: amountMinor,
      currency: "UAH",
      status: "active",
      expiresAt,
      transactions: {
        create: {
          type: "issue",
          deltaMinor: amountMinor,
          operationKey: `admin-issue-${crypto.randomUUID()}`,
        },
      },
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "gift_certificate",
    objectId: created.id,
    action: "certificate.issue",
    after: {
      codeLast4: created.codeLast4,
      amountUah: data.amountUah,
      expiresAt: created.expiresAt.toISOString(),
    },
  });

  // Return plainCode ONCE so admin can copy and send it to the customer
  return NextResponse.json(
    { certificate: created, plainCode },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = patchCertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid certificate update", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await prisma.giftCertificate.update({
    where: { id: parsed.data.id },
    data: { status: parsed.data.status },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "gift_certificate",
    objectId: updated.id,
    action: "certificate.status_update",
    after: { status: updated.status },
  });

  return NextResponse.json({ certificate: updated });
}
