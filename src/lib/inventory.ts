import { Prisma } from "@/generated/prisma/client";

export class OutOfStockError extends Error {
  readonly variantId: string;
  readonly requested: number;
  readonly available: number;

  constructor(variantId: string, requested: number, available: number) {
    super(
      `Insufficient stock for variant ${variantId}: requested ${requested}, available ${available}`
    );
    this.name = "OutOfStockError";
    this.variantId = variantId;
    this.requested = requested;
    this.available = available;
  }
}

interface LockedLotRow {
  id: string;
  variant_id: string;
  current_qty: number;
  expires_at: Date;
}

interface ActiveReservedRow {
  lot_id: string;
  reserved: bigint | number;
}

/**
 * Expands bundles (`is_bundle = true`) into leaf physical child SKUs and returns
 * a sorted list of `{ variantId, quantity }` demands (sorted by variantId to prevent deadlocks).
 */
export async function expandBundleDemands(
  tx: Prisma.TransactionClient,
  requested: Array<{ variantId: string; quantity: number }>
): Promise<Array<{ variantId: string; quantity: number }>> {
  const variantIds = Array.from(new Set(requested.map((r) => r.variantId)));
  const variants = await tx.productVariant.findMany({
    where: { id: { in: variantIds }, isActive: true, deletedAt: null },
    include: { bundleComponents: true },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));

  const demandMap = new Map<string, number>();

  for (const line of requested) {
    const variant = byId.get(line.variantId);
    if (!variant) {
      throw new OutOfStockError(line.variantId, line.quantity, 0);
    }

    if (variant.isBundle && variant.bundleComponents.length > 0) {
      for (const comp of variant.bundleComponents) {
        const prev = demandMap.get(comp.childVariantId) ?? 0;
        demandMap.set(comp.childVariantId, prev + comp.quantity * line.quantity);
      }
    } else {
      const prev = demandMap.get(variant.id) ?? 0;
      demandMap.set(variant.id, prev + line.quantity);
    }
  }

  return Array.from(demandMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([variantId, quantity]) => ({ variantId, quantity }));
}

/**
 * Atomically locks active unexpired FEFO lots (`ORDER BY variant_id, expires_at ASC FOR UPDATE`)
 * and creates `stock_reservations` for an order. Throws `OutOfStockError` if any SKU is short.
 */
export async function reserveStockForOrder(
  tx: Prisma.TransactionClient,
  params: {
    orderId: string;
    items: Array<{ variantId: string; quantity: number }>;
    expiresAt: Date;
  }
): Promise<Array<{ variantId: string; lotId: string; quantity: number }>> {
  const demands = await expandBundleDemands(tx, params.items);
  const allocations: Array<{ variantId: string; lotId: string; quantity: number }> = [];

  for (const demand of demands) {
    // Lock all active, unexpired lots for this variant in deterministic FEFO order
    const lots = await tx.$queryRaw<LockedLotRow[]>`
      SELECT id, variant_id, current_qty, expires_at
      FROM inventory_lots
      WHERE variant_id = ${demand.variantId}
        AND status = 'active'
        AND expires_at > NOW()
        AND current_qty > 0
      ORDER BY expires_at ASC, id ASC
      FOR UPDATE
    `;

    const lotIds = lots.map((l) => l.id);
    const reservedByLot = new Map<string, number>();

    if (lotIds.length > 0) {
      const reservedRows = await tx.$queryRaw<ActiveReservedRow[]>`
        SELECT lot_id, COALESCE(SUM(quantity), 0) AS reserved
        FROM stock_reservations
        WHERE variant_id = ${demand.variantId}
          AND status = 'active'
          AND expires_at > NOW()
          AND lot_id IS NOT NULL
        GROUP BY lot_id
      `;
      for (const row of reservedRows) {
        reservedByLot.set(row.lot_id, Number(row.reserved));
      }
    }

    let remaining = demand.quantity;
    let totalAvailable = 0;

    for (const lot of lots) {
      const alreadyReserved = reservedByLot.get(lot.id) ?? 0;
      const freeInLot = Math.max(0, lot.current_qty - alreadyReserved);
      totalAvailable += freeInLot;
      if (freeInLot <= 0 || remaining <= 0) continue;

      const take = Math.min(freeInLot, remaining);
      await tx.stockReservation.create({
        data: {
          orderId: params.orderId,
          variantId: demand.variantId,
          lotId: lot.id,
          quantity: take,
          status: "active",
          expiresAt: params.expiresAt,
        },
      });
      allocations.push({ variantId: demand.variantId, lotId: lot.id, quantity: take });
      remaining -= take;
    }

    if (remaining > 0) {
      throw new OutOfStockError(demand.variantId, demand.quantity, totalAvailable);
    }
  }

  return allocations;
}

/**
 * Commits active reservations for a paid/confirmed order:
 * - transitions `stock_reservations` to `committed`
 * - deducts `inventory_lots.current_qty` (marking lot `depleted` when 0)
 * - appends immutable `inventory_ledger` rows (`reason = 'sale'`)
 * - records `order_item_allocations` for traceability & partial returns
 */
interface ClaimedReservationRow {
  id: string;
  variant_id: string;
  lot_id: string | null;
  quantity: number;
}

export async function commitReservationsForOrder(
  tx: Prisma.TransactionClient,
  orderId: string
): Promise<boolean> {
  // Atomically claim only active reservations to prevent concurrent double-deduction
  const reservations = await tx.$queryRaw<ClaimedReservationRow[]>`
    UPDATE stock_reservations
    SET status = 'committed'
    WHERE order_id = ${orderId}
      AND status = 'active'
    RETURNING id, variant_id, lot_id, quantity
  `;

  if (reservations.length === 0) {
    return false;
  }

  reservations.sort((a, b) =>
    a.variant_id.localeCompare(b.variant_id) || a.id.localeCompare(b.id)
  );

  const orderItems = await tx.orderItem.findMany({
    where: { orderId },
    include: { variant: { include: { bundleComponents: true } } },
  });

  // Track remaining unallocated demand per (orderItemId, childVariantId)
  const itemDemand = new Map<string, number>();
  for (const oi of orderItems) {
    if (oi.variant?.isBundle && oi.variant.bundleComponents.length > 0) {
      for (const comp of oi.variant.bundleComponents) {
        itemDemand.set(`${oi.id}:${comp.childVariantId}`, comp.quantity * oi.quantity);
      }
    } else if (oi.variantId) {
      itemDemand.set(`${oi.id}:${oi.variantId}`, oi.quantity);
    }
  }

  for (const res of reservations) {
    if (!res.lot_id) continue;

    const updatedLot = await tx.inventoryLot.update({
      where: { id: res.lot_id },
      data: { currentQty: { decrement: res.quantity } },
    });

    if (updatedLot.currentQty <= 0) {
      await tx.inventoryLot.update({
        where: { id: res.lot_id },
        data: { status: "depleted" },
      });
    }

    await tx.inventoryLedger.create({
      data: {
        lotId: res.lot_id,
        variantId: res.variant_id,
        deltaQty: -res.quantity,
        reason: "sale",
        orderId,
      },
    });

    // Distribute allocation across matching order items proportionally to remaining demand
    let remainingToAssign = res.quantity;
    for (const oi of orderItems) {
      if (remainingToAssign <= 0) break;
      const demandKey = `${oi.id}:${res.variant_id}`;
      const needed = itemDemand.get(demandKey) ?? 0;
      if (needed <= 0) continue;

      const assignQty = Math.min(needed, remainingToAssign);
      itemDemand.set(demandKey, needed - assignQty);
      remainingToAssign -= assignQty;

      await tx.orderItemAllocation.create({
        data: {
          orderItemId: oi.id,
          variantId: res.variant_id,
          lotId: res.lot_id,
          quantity: assignQty,
        },
      });
    }
  }

  return true;
}

/**
 * Releases active reservations for an expired or cancelled order.
 */
export async function releaseReservationsForOrder(
  tx: Prisma.TransactionClient,
  orderId: string,
  targetStatus: "released" | "expired" = "released"
): Promise<number> {
  const result = await tx.stockReservation.updateMany({
    where: { orderId, status: "active" },
    data: { status: targetStatus },
  });
  return result.count;
}

/**
 * Releases applied promo redemptions and refunds any redeemed gift certificate
 * balance when an order is expired or cancelled (idempotent via operationKey).
 */
export async function releaseOrderDiscounts(
  tx: Prisma.TransactionClient,
  orderId: string
): Promise<void> {
  await tx.promoCodeRedemption.updateMany({
    where: { orderId, status: "applied" },
    data: { status: "released" },
  });

  const redeemTx = await tx.giftCertificateTransaction.findFirst({
    where: { orderId, type: "redeem" },
  });
  if (!redeemTx || redeemTx.deltaMinor >= 0) return;

  const refundOpKey = `order-cert-refund:${orderId}`;
  const existingRefund = await tx.giftCertificateTransaction.findUnique({
    where: { operationKey: refundOpKey },
  });
  if (existingRefund) return;

  const refundAmount = Math.abs(redeemTx.deltaMinor);
  const lockedCerts = await tx.$queryRaw<
    Array<{ id: string; status: string; expires_at: Date }>
  >`
    SELECT id, status, expires_at
    FROM gift_certificates
    WHERE id = ${redeemTx.certificateId}::uuid
    FOR UPDATE
  `;
  const cert = lockedCerts[0];
  if (!cert) return;

  const shouldRestoreActive =
    cert.status === "redeemed" && cert.expires_at >= new Date();

  await tx.giftCertificate.update({
    where: { id: cert.id },
    data: {
      balanceMinor: { increment: refundAmount },
      ...(shouldRestoreActive ? { status: "active" } : {}),
    },
  });

  await tx.giftCertificateTransaction.create({
    data: {
      certificateId: cert.id,
      orderId,
      type: "refund",
      deltaMinor: refundAmount,
      operationKey: refundOpKey,
    },
  });
}

/**
 * Restocks committed inventory allocations back into their original lots when
 * an already-confirmed/committed order is cancelled by an admin (idempotent).
 */
export async function restockCommittedOrderForCancellation(
  tx: Prisma.TransactionClient,
  orderId: string,
  actorUserId: string | null = null
): Promise<number> {
  const existingRestock = await tx.inventoryLedger.findFirst({
    where: {
      orderId,
      reason: "return_restock",
      returnId: null,
    },
    select: { id: true },
  });
  if (existingRestock) return 0;

  const allocations = await tx.orderItemAllocation.findMany({
    where: { orderItem: { orderId } },
  });
  if (allocations.length === 0) return 0;

  let totalRestocked = 0;
  for (const alloc of allocations) {
    const lot = await tx.inventoryLot.findUnique({
      where: { id: alloc.lotId },
      select: { id: true, expiresAt: true },
    });
    if (!lot) continue;

    const isUnexpired = lot.expiresAt > new Date();
    await tx.inventoryLot.update({
      where: { id: alloc.lotId },
      data: {
        currentQty: { increment: alloc.quantity },
        ...(isUnexpired ? { status: "active" } : {}),
      },
    });

    await tx.inventoryLedger.create({
      data: {
        lotId: alloc.lotId,
        variantId: alloc.variantId,
        deltaQty: alloc.quantity,
        reason: "return_restock",
        note: "Скасування замовлення адміністратором",
        orderId,
        actorUserId,
      },
    });
    totalRestocked += alloc.quantity;
  }

  return totalRestocked;
}
