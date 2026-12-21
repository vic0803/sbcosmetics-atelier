import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./prisma";
import { getSiteUrl } from "./seo-config";

const LOW_STOCK_THRESHOLD = 5;

/**
 * Checks sellable FEFO stock for the given physical variant IDs and enqueues
 * at most one daily `telegram.notify_low_stock` outbox event per variant
 * when sellable quantity drops to <= 5 units.
 */
export async function enqueueLowStockAlertsIfNeeded(
  variantIds: string[]
): Promise<number> {
  const uniqueIds = Array.from(new Set(variantIds.filter(Boolean)));
  if (uniqueIds.length === 0) return 0;

  const now = new Date();
  const dayKey = now.toISOString().slice(0, 10);
  const siteUrl = getSiteUrl();

  const [variants, activeRes] = await Promise.all([
    prisma.productVariant.findMany({
      where: { id: { in: uniqueIds }, isBundle: false, deletedAt: null },
      include: {
        translations: { where: { locale: "uk" } },
        product: {
          include: { translations: { where: { locale: "uk" } } },
        },
        inventoryLots: {
          where: { status: "active", expiresAt: { gt: now } },
          select: { currentQty: true },
        },
      },
    }),
    prisma.stockReservation.groupBy({
      by: ["variantId"],
      where: {
        variantId: { in: uniqueIds },
        status: "active",
        expiresAt: { gt: now },
      },
      _sum: { quantity: true },
    }),
  ]);

  const resMap = new Map(activeRes.map((r) => [r.variantId, r._sum.quantity ?? 0]));
  let queued = 0;

  for (const v of variants) {
    const onHand = v.inventoryLots.reduce((s, l) => s + l.currentQty, 0);
    const reserved = resMap.get(v.id) ?? 0;
    const sellable = Math.max(0, onHand - reserved);

    if (sellable > LOW_STOCK_THRESHOLD) continue;

    const operationKey = `telegram:low_stock:${v.id}:${dayKey}`;
    try {
      await prisma.outboxEvent.create({
        data: {
          eventType: "telegram.notify_low_stock",
          aggregateType: "product_variant",
          aggregateId: v.id,
          operationKey,
          payload: {
            sku: v.sku,
            productName: v.product.translations[0]?.name ?? v.product.slug,
            variantTitle: v.translations[0]?.title ?? v.sku,
            sellableQty: sellable,
            inventoryUrl: `${siteUrl}/admin/inventory`,
          } as Prisma.InputJsonValue,
          status: "pending",
        },
      });
      queued += 1;
    } catch {
      // Unique operationKey already queued today — skip duplicate alert
    }
  }

  return queued;
}
