import {
  AdminInventoryClient,
  type InventoryVariantRow,
  type LedgerEntryRow,
  type OutboxEventRow,
} from "@/components/admin/AdminInventoryClient";
import { requireAdminPage, WAREHOUSE_ROLES } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  const admin = await requireAdminPage(WAREHOUSE_ROLES);
  if (!admin) return null;

  const now = new Date();

  const [variants, activeReservations, recentLedger, outboxEvents] =
    await Promise.all([
      prisma.productVariant.findMany({
        where: { isBundle: false, deletedAt: null },
        include: {
          translations: true,
          product: {
            select: {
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
        take: 40,
      }),
      prisma.outboxEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
      }),
    ]);

  const reservedMap = new Map(
    activeReservations.map((r) => [r.variantId, r._sum.quantity ?? 0])
  );

  const initialVariants: InventoryVariantRow[] = variants.map((v) => {
    const reserved = reservedMap.get(v.id) ?? 0;
    const onHand = v.inventoryLots
      .filter((l) => l.status === "active" && l.expiresAt > now)
      .reduce((sum, l) => sum + l.currentQty, 0);
    return {
      id: v.id,
      sku: v.sku,
      productName: v.product.translations[0]?.name ?? v.product.slug,
      variantTitle:
        v.translations.find((t) => t.locale === "uk")?.title ?? v.sku,
      priceUah: Math.round(v.priceMinor / 100),
      onHand,
      reserved,
      sellable: Math.max(0, onHand - reserved),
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

  const initialLedger: LedgerEntryRow[] = recentLedger.map((entry) => ({
    id: entry.id,
    lotCode: entry.lot.lotCode,
    sku: entry.variant.sku,
    productName:
      entry.variant.product.translations[0]?.name ?? entry.variant.sku,
    deltaQty: entry.deltaQty,
    reason: entry.reason,
    note: entry.note,
    createdAt: entry.createdAt.toISOString(),
  }));

  const initialOutbox: OutboxEventRow[] = outboxEvents.map((ev) => ({
    id: ev.id,
    eventType: ev.eventType,
    aggregateType: ev.aggregateType,
    aggregateId: ev.aggregateId,
    status: ev.status,
    attempts: ev.attempts,
    lastError: ev.lastError,
    createdAt: ev.createdAt.toISOString(),
    processedAt: ev.processedAt?.toISOString() ?? null,
  }));

  return (
    <AdminInventoryClient
      initialVariants={initialVariants}
      initialLedger={initialLedger}
      initialOutbox={initialOutbox}
    />
  );
}
