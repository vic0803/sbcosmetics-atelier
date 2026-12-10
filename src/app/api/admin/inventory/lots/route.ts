import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  requireAdminApi,
  WAREHOUSE_ROLES,
} from "@/lib/admin-auth";
import { revalidateCatalogCache } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";

const createLotSchema = z.object({
  variantId: z.string().trim().min(1),
  lotCode: z.string().trim().min(2).max(64),
  manufacturedAt: z.string().min(4),
  expiresAt: z.string().min(4),
  initialQty: z.number().int().positive().max(100000),
  unitCostUah: z.number().min(0).max(100000),
  note: z.string().trim().max(300).optional(),
});

export async function GET() {
  const authResult = await requireAdminApi(WAREHOUSE_ROLES);
  if (!authResult.ok) return authResult.response;

  const now = new Date();

  const [variants, activeReservations, recentLedger] = await Promise.all([
    prisma.productVariant.findMany({
      where: { isBundle: false, deletedAt: null },
      include: {
        translations: true,
        product: {
          select: {
            id: true,
            slug: true,
            translations: { where: { locale: "uk" }, select: { name: true } },
          },
        },
        inventoryLots: {
          orderBy: [{ expiresAt: "asc" }, { createdAt: "desc" }],
        },
      },
      orderBy: [{ productId: "asc" }, { sortOrder: "asc" }],
    }),
    prisma.stockReservation.groupBy({
      by: ["variantId"],
      where: { status: "active", expiresAt: { gt: now } },
      _sum: { quantity: true },
    }),
    prisma.inventoryLedger.findMany({
      include: {
        lot: { select: { lotCode: true } },
        variant: {
          select: {
            sku: true,
            product: {
              select: {
                translations: {
                  where: { locale: "uk" },
                  select: { name: true },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  const reservedMap = new Map(
    activeReservations.map((r) => [r.variantId, r._sum.quantity ?? 0])
  );

  const formattedVariants = variants.map((v) => {
    const reserved = reservedMap.get(v.id) ?? 0;
    const onHand = v.inventoryLots
      .filter((l) => l.status === "active" && l.expiresAt > now)
      .reduce((sum, l) => sum + l.currentQty, 0);
    const sellable = Math.max(0, onHand - reserved);

    return {
      id: v.id,
      sku: v.sku,
      productName: v.product.translations[0]?.name ?? v.product.slug,
      variantTitle:
        v.translations.find((t) => t.locale === "uk")?.title ?? v.sku,
      priceUah: Math.round(v.priceMinor / 100),
      onHand,
      reserved,
      sellable,
      lots: v.inventoryLots.map((l) => ({
        id: l.id,
        lotCode: l.lotCode,
        manufacturedAt: l.manufacturedAt.toISOString(),
        expiresAt: l.expiresAt.toISOString(),
        initialQty: l.initialQty,
        currentQty: l.currentQty,
        unitCostUah: Math.round(l.unitCostMinor / 100),
        status: l.status,
      })),
    };
  });

  return NextResponse.json({
    variants: formattedVariants,
    recentLedger: recentLedger.map((entry) => ({
      id: entry.id,
      lotCode: entry.lot.lotCode,
      sku: entry.variant.sku,
      productName:
        entry.variant.product.translations[0]?.name ?? entry.variant.sku,
      deltaQty: entry.deltaQty,
      reason: entry.reason,
      note: entry.note,
      createdAt: entry.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi(WAREHOUSE_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = createLotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const manufacturedAt = new Date(data.manufacturedAt);
  const expiresAt = new Date(data.expiresAt);
  if (
    Number.isNaN(manufacturedAt.getTime()) ||
    Number.isNaN(expiresAt.getTime()) ||
    expiresAt <= manufacturedAt
  ) {
    return NextResponse.json(
      { error: "Expiration date must be later than manufacture date" },
      { status: 400 }
    );
  }

  const variant = await prisma.productVariant.findUnique({
    where: { id: data.variantId },
    select: { id: true, sku: true, product: { select: { slug: true } } },
  });
  if (!variant) {
    return NextResponse.json({ error: "Variant not found" }, { status: 404 });
  }

  const duplicate = await prisma.inventoryLot.findUnique({
    where: {
      variantId_lotCode: {
        variantId: data.variantId,
        lotCode: data.lotCode,
      },
    },
    select: { id: true },
  });
  if (duplicate) {
    return NextResponse.json(
      { error: `Lot "${data.lotCode}" already exists for SKU ${variant.sku}` },
      { status: 409 }
    );
  }

  const unitCostMinor = Math.round(data.unitCostUah * 100);
  const actorUserId = authResult.user.id.startsWith("staff:")
    ? null
    : authResult.user.id;

  const created = await prisma.$transaction(async (tx) => {
    const lot = await tx.inventoryLot.create({
      data: {
        variantId: data.variantId,
        lotCode: data.lotCode,
        manufacturedAt,
        expiresAt,
        initialQty: data.initialQty,
        currentQty: data.initialQty,
        unitCostMinor,
        status: "active",
      },
    });

    await tx.inventoryLedger.create({
      data: {
        lotId: lot.id,
        variantId: data.variantId,
        deltaQty: data.initialQty,
        reason: "production_receipt",
        note: data.note || `Приймання партії ${data.lotCode}`,
        actorUserId,
      },
    });

    return lot;
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "inventory_lot",
    objectId: created.id,
    action: "inventory.lot_receive",
    after: {
      variantId: data.variantId,
      sku: variant.sku,
      lotCode: data.lotCode,
      qty: data.initialQty,
    },
  });

  revalidateCatalogCache(variant.product.slug);

  return NextResponse.json({ lot: created }, { status: 201 });
}
