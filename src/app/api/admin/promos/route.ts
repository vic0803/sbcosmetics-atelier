import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const createPromoSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .transform((v) => v.toUpperCase()),
  discountType: z.enum(["percent", "fixed_minor"]),
  discountValue: z.number().int().positive(),
  minOrderUah: z.number().min(0).default(0),
  maxUses: z.number().int().positive().nullable().optional(),
  maxUsesPerUser: z.number().int().positive().nullable().optional(),
  validTo: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

const patchPromoSchema = z.object({
  id: z.string().uuid(),
  isActive: z.boolean(),
});

export async function GET() {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const promos = await prisma.promoCode.findMany({
    include: {
      _count: { select: { redemptions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    promos: promos.map((p) => ({
      id: p.id,
      code: p.code,
      discountType: p.discountType,
      discountValue:
        p.discountType === "fixed_minor"
          ? Math.round(p.discountValue / 100)
          : p.discountValue,
      minOrderUah: Math.round(p.minOrderMinor / 100),
      maxUses: p.maxUses,
      maxUsesPerUser: p.maxUsesPerUser,
      usedCount: p._count.redemptions,
      validFrom: p.validFrom?.toISOString() ?? null,
      validTo: p.validTo?.toISOString() ?? null,
      isActive: p.isActive,
      createdAt: p.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = createPromoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.discountType === "percent" && data.discountValue > 100) {
    return NextResponse.json(
      { error: "Percent discount cannot exceed 100%" },
      { status: 400 }
    );
  }

  const existing = await prisma.promoCode.findUnique({
    where: { code: data.code },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Promo code "${data.code}" already exists` },
      { status: 409 }
    );
  }

  const storedDiscountValue =
    data.discountType === "fixed_minor"
      ? Math.round(data.discountValue * 100)
      : data.discountValue;

  const created = await prisma.promoCode.create({
    data: {
      code: data.code,
      discountType: data.discountType,
      discountValue: storedDiscountValue,
      minOrderMinor: Math.round(data.minOrderUah * 100),
      maxUses: data.maxUses ?? null,
      maxUsesPerUser: data.maxUsesPerUser ?? 1,
      validFrom: new Date(),
      validTo: data.validTo ? new Date(data.validTo) : null,
      isActive: data.isActive,
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "promo_code",
    objectId: created.id,
    action: "promo.create",
    after: {
      code: created.code,
      discountType: created.discountType,
      discountValue: created.discountValue,
    },
  });

  return NextResponse.json({ promo: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = patchPromoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid promo update", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await prisma.promoCode.update({
    where: { id: parsed.data.id },
    data: { isActive: parsed.data.isActive },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "promo_code",
    objectId: updated.id,
    action: "promo.toggle",
    after: { code: updated.code, isActive: updated.isActive },
  });

  return NextResponse.json({ promo: updated });
}
