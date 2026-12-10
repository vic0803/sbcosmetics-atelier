import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import { revalidateCatalogCache } from "@/lib/catalog";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo-config";

const createReturnSchema = z.object({
  reason: z.string().trim().min(2).max(500),
  items: z
    .array(
      z.object({
        orderItemId: z.string().uuid(),
        quantity: z.number().int().positive(),
        restockCondition: z.enum(["sealed_restock", "opened_write_off"]),
      })
    )
    .min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const order = await prisma.order.findFirst({
    where: isUuid ? { id } : { orderNumber: id },
    include: {
      items: {
        include: {
          allocations: true,
        },
      },
    },
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createReturnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid return payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const orderItemsById = new Map(order.items.map((item) => [item.id, item]));
  const actorUserId = authResult.user.id.startsWith("staff:")
    ? null
    : authResult.user.id;

  class ReturnValidationError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "ReturnValidationError";
    }
  }

  let createdReturn: Awaited<ReturnType<typeof prisma.return.create>>;
  let totalRefundMinor = 0;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Lock order row to prevent concurrent duplicate return submissions
      await tx.$queryRaw`
        SELECT id FROM orders WHERE id = ${order.id}::uuid FOR UPDATE
      `;

      const priorReturns = await tx.return.findMany({
        where: {
          orderId: order.id,
          status: { not: "rejected" },
        },
        include: { items: true },
      });

      const previouslyReturnedQty = new Map<string, number>();
      const previouslyRefundedPerItem = new Map<string, number>();
      let previouslyRefundedToPayment = 0;
      let previouslyRefundedToCert = 0;

      for (const pr of priorReturns) {
        previouslyRefundedToPayment += pr.refundToPaymentMinor;
        previouslyRefundedToCert += pr.refundToCertificateMinor;
        for (const pi of pr.items) {
          previouslyReturnedQty.set(
            pi.orderItemId,
            (previouslyReturnedQty.get(pi.orderItemId) ?? 0) + pi.quantity
          );
          previouslyRefundedPerItem.set(
            pi.orderItemId,
            (previouslyRefundedPerItem.get(pi.orderItemId) ?? 0) +
              pi.refundAmountMinor
          );
        }
      }

      // Check cumulative quantities & compute discounted per-item refunds
      const requestedQtyPerItem = new Map<string, number>();
      const computedItems: Array<{
        orderItemId: string;
        quantity: number;
        restockCondition: "sealed_restock" | "opened_write_off";
        refundAmountMinor: number;
      }> = [];

      let batchRefundMinor = 0;

      for (const reqItem of parsed.data.items) {
        const oi = orderItemsById.get(reqItem.orderItemId);
        if (!oi) {
          throw new ReturnValidationError(
            `Order item ${reqItem.orderItemId} not found in this order`
          );
        }

        const priorQty = previouslyReturnedQty.get(oi.id) ?? 0;
        const alreadyInBatch = requestedQtyPerItem.get(oi.id) ?? 0;
        if (priorQty + alreadyInBatch + reqItem.quantity > oi.quantity) {
          throw new ReturnValidationError(
            `Return quantity exceeds remaining returnable quantity for ${oi.productNameSnapshot}`
          );
        }
        requestedQtyPerItem.set(oi.id, alreadyInBatch + reqItem.quantity);

        // Net line value after prorated promo discount
        const netLineTotal = Math.max(0, oi.totalMinor - oi.discountAllocatedMinor);
        const priorItemRefund = previouslyRefundedPerItem.get(oi.id) ?? 0;
        const isReturningRemaining =
          priorQty + alreadyInBatch + reqItem.quantity === oi.quantity;
        const itemRefundMinor = isReturningRemaining
          ? Math.max(0, netLineTotal - priorItemRefund)
          : Math.min(
              Math.max(0, netLineTotal - priorItemRefund),
              Math.round((netLineTotal * reqItem.quantity) / oi.quantity)
            );

        previouslyRefundedPerItem.set(oi.id, priorItemRefund + itemRefundMinor);
        batchRefundMinor += itemRefundMinor;
        computedItems.push({
          orderItemId: reqItem.orderItemId,
          quantity: reqItem.quantity,
          restockCondition: reqItem.restockCondition,
          refundAmountMinor: itemRefundMinor,
        });
      }

      // Split refund between payment (capped at paid cash) and certificate
      const remainingCashRefundable = Math.max(
        0,
        order.totalPayableMinor - previouslyRefundedToPayment
      );
      const refundToPaymentMinor = Math.min(
        batchRefundMinor,
        remainingCashRefundable
      );
      const remainingCertRefundable = Math.max(
        0,
        order.certificateAppliedMinor - previouslyRefundedToCert
      );
      const refundToCertificateMinor = Math.min(
        Math.max(0, batchRefundMinor - refundToPaymentMinor),
        remainingCertRefundable
      );

      const ret = await tx.return.create({
        data: {
          orderId: order.id,
          status: "received",
          reason: parsed.data.reason,
          refundToPaymentMinor,
          refundToCertificateMinor,
          items: {
            create: computedItems,
          },
        },
        include: { items: true },
      });

      // Restock sealed items back into FEFO inventory lots (supporting bundles)
      for (const ri of computedItems) {
        const oi = orderItemsById.get(ri.orderItemId)!;

        if (oi.allocations.length > 0) {
          // Restock each allocated child/direct lot proportionally
          const restockEntries: Array<{
            lotId: string;
            variantId: string;
            qty: number;
          }> = [];

          if (oi.isBundle) {
            for (const alloc of oi.allocations) {
              const qtyForAlloc = Math.max(
                1,
                Math.round((alloc.quantity * ri.quantity) / oi.quantity)
              );
              restockEntries.push({
                lotId: alloc.lotId,
                variantId: alloc.variantId,
                qty: Math.min(alloc.quantity, qtyForAlloc),
              });
            }
          } else {
            let remainingToRestock = ri.quantity;
            for (const alloc of oi.allocations) {
              if (remainingToRestock <= 0) break;
              const take = Math.min(alloc.quantity, remainingToRestock);
              restockEntries.push({
                lotId: alloc.lotId,
                variantId: alloc.variantId,
                qty: take,
              });
              remainingToRestock -= take;
            }
          }

          for (const entry of restockEntries) {
            if (ri.restockCondition === "sealed_restock") {
              await tx.inventoryLot.update({
                where: { id: entry.lotId },
                data: {
                  currentQty: { increment: entry.qty },
                  status: "active",
                },
              });
              await tx.inventoryLedger.create({
                data: {
                  lotId: entry.lotId,
                  variantId: entry.variantId,
                  deltaQty: entry.qty,
                  reason: "return_restock",
                  note: `Повернення (запечатано): ${parsed.data.reason}`,
                  orderId: order.id,
                  returnId: ret.id,
                  actorUserId,
                },
              });
            } else {
              await tx.inventoryLedger.create({
                data: {
                  lotId: entry.lotId,
                  variantId: entry.variantId,
                  deltaQty: 0,
                  reason: "damage_write_off",
                  note: `Повернення (відкрито / списано ${entry.qty} шт.): ${parsed.data.reason}`,
                  orderId: order.id,
                  returnId: ret.id,
                  actorUserId,
                },
              });
            }
          }
          continue;
        }

        if (!oi.variantId || oi.isBundle) continue;

        const fallbackLot = await tx.inventoryLot.findFirst({
          where: { variantId: oi.variantId },
          orderBy: { expiresAt: "desc" },
          select: { id: true },
        });
        if (!fallbackLot) continue;

        if (ri.restockCondition === "sealed_restock") {
          await tx.inventoryLot.update({
            where: { id: fallbackLot.id },
            data: {
              currentQty: { increment: ri.quantity },
              status: "active",
            },
          });
          await tx.inventoryLedger.create({
            data: {
              lotId: fallbackLot.id,
              variantId: oi.variantId,
              deltaQty: ri.quantity,
              reason: "return_restock",
              note: `Повернення (запечатано): ${parsed.data.reason}`,
              orderId: order.id,
              returnId: ret.id,
              actorUserId,
            },
          });
        } else {
          await tx.inventoryLedger.create({
            data: {
              lotId: fallbackLot.id,
              variantId: oi.variantId,
              deltaQty: 0,
              reason: "damage_write_off",
              note: `Повернення (відкрито / списано ${ri.quantity} шт.): ${parsed.data.reason}`,
              orderId: order.id,
              returnId: ret.id,
              actorUserId,
            },
          });
        }
      }

      const allItemsReturned = order.items.every((oi) => {
        const returnedTotal =
          (previouslyReturnedQty.get(oi.id) ?? 0) +
          (requestedQtyPerItem.get(oi.id) ?? 0);
        return returnedTotal >= oi.quantity;
      });

      const cumulativeRefundToPayment =
        previouslyRefundedToPayment + refundToPaymentMinor;
      const cumulativeRefundTotal =
        cumulativeRefundToPayment +
        previouslyRefundedToCert +
        refundToCertificateMinor;

      const nextPaymentStatus =
        order.totalPayableMinor > 0 &&
        cumulativeRefundToPayment >= order.totalPayableMinor
          ? "refunded"
          : cumulativeRefundTotal > 0
            ? "partially_refunded"
            : order.paymentStatus;

      await tx.order.update({
        where: { id: order.id },
        data: {
          ...(allItemsReturned ? { fulfillmentStatus: "returned" } : {}),
          paymentStatus: nextPaymentStatus,
        },
      });

      return { ret, batchRefundMinor };
    });

    createdReturn = result.ret;
    totalRefundMinor = result.batchRefundMinor;
  } catch (err) {
    if (err instanceof ReturnValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "return",
    objectId: createdReturn.id,
    action: "order.return_create",
    after: {
      orderNumber: order.orderNumber,
      refundMinor: totalRefundMinor,
      itemsCount: parsed.data.items.length,
    },
  });

  revalidateCatalogCache();

  await prisma.outboxEvent
    .create({
      data: {
        eventType: "telegram.notify_incident",
        aggregateType: "order",
        aggregateId: order.id,
        operationKey: `telegram:return:${createdReturn.id}`,
        payload: {
          kind: "return_created",
          orderId: order.id,
          orderNumber: order.orderNumber,
          title: "Оформлено повернення товару",
          details: `Сума: ${Math.round(totalRefundMinor / 100)} ₴ · Позицій: ${parsed.data.items.length} · Причина: ${parsed.data.reason}`,
          adminOrderUrl: `${getSiteUrl()}/admin/orders/${order.id}`,
        },
        status: "pending",
      },
    })
    .catch(() => {});
  void processPendingOutboxEvents(5).catch(() => {});

  return NextResponse.json({ returnRecord: createdReturn }, { status: 201 });
}
