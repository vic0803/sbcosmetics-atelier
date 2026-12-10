import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import {
  commitReservationsForOrder,
  releaseOrderDiscounts,
  releaseReservationsForOrder,
  restockCommittedOrderForCancellation,
} from "@/lib/inventory";
import { enqueueLowStockAlertsIfNeeded } from "@/lib/low-stock-alert";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo-config";

const patchOrderSchema = z.object({
  orderStatus: z
    .enum([
      "new",
      "confirmed",
      "packing",
      "completed",
      "cancelled",
      "needs_manual_review",
    ])
    .optional(),
  paymentStatus: z
    .enum([
      "unpaid",
      "partially_paid",
      "paid",
      "partially_refunded",
      "refunded",
    ])
    .optional(),
  fulfillmentStatus: z
    .enum(["unfulfilled", "ready_to_ship", "shipped", "delivered", "returned"])
    .optional(),
  note: z.string().trim().max(500).optional(),
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: UUID_RE.test(id) ? { id } : { orderNumber: id },
    include: {
      items: {
        include: {
          allocations: {
            include: {
              lot: { select: { lotCode: true, expiresAt: true } },
            },
          },
        },
      },
      payments: { orderBy: { createdAt: "desc" } },
      shipments: { orderBy: { createdAt: "desc" } },
      fiscalReceipts: { orderBy: { createdAt: "desc" } },
      returns: {
        include: { items: true },
        orderBy: { createdAt: "desc" },
      },
      stockReservations: {
        include: {
          lot: { select: { lotCode: true, expiresAt: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const outboxEvents = await prisma.outboxEvent.findMany({
    where: { aggregateId: order.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ order, outboxEvents });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const existing = await prisma.order.findFirst({
    where: UUID_RE.test(id) ? { id } : { orderNumber: id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid order status update", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  let reservationAction: string | null = null;

  const updated = await prisma.$transaction(async (tx) => {
    const nextOrder = await tx.order.update({
      where: { id: existing.id },
      data: {
        ...(data.orderStatus !== undefined
          ? { orderStatus: data.orderStatus }
          : {}),
        ...(data.paymentStatus !== undefined
          ? { paymentStatus: data.paymentStatus }
          : {}),
        ...(data.fulfillmentStatus !== undefined
          ? { fulfillmentStatus: data.fulfillmentStatus }
          : {}),
      },
    });

    if (
      data.orderStatus === "cancelled" &&
      existing.orderStatus !== "cancelled"
    ) {
      const released = await releaseReservationsForOrder(
        tx,
        existing.id,
        "released"
      );
      if (released > 0) {
        reservationAction = `released:${released}`;
      } else {
        const actorUserId = authResult.user.id.startsWith("staff:")
          ? null
          : authResult.user.id;
        const restocked = await restockCommittedOrderForCancellation(
          tx,
          existing.id,
          actorUserId
        );
        if (restocked > 0) reservationAction = `restocked:${restocked}`;
      }
      await releaseOrderDiscounts(tx, existing.id);
    } else if (
      data.orderStatus === "confirmed" ||
      data.paymentStatus === "paid"
    ) {
      const committed = await commitReservationsForOrder(tx, existing.id);
      if (committed) reservationAction = "committed";
    }

    return nextOrder;
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "order",
    objectId: existing.orderNumber,
    action: "order.status_update",
    before: {
      orderStatus: existing.orderStatus,
      paymentStatus: existing.paymentStatus,
      fulfillmentStatus: existing.fulfillmentStatus,
    },
    after: {
      orderStatus: updated.orderStatus,
      paymentStatus: updated.paymentStatus,
      fulfillmentStatus: updated.fulfillmentStatus,
      reservationAction,
      note: data.note,
    },
  });

  const siteUrl = getSiteUrl();
  const cust = (
    existing.customerSnapshot && typeof existing.customerSnapshot === "object"
      ? existing.customerSnapshot
      : {}
  ) as Record<string, unknown>;

  if (
    data.paymentStatus === "paid" &&
    existing.paymentStatus !== "paid"
  ) {
    await prisma.outboxEvent
      .create({
        data: {
          eventType: "telegram.notify_payment_paid",
          aggregateType: "order",
          aggregateId: existing.id,
          operationKey: `telegram:paid:admin:${existing.id}:${Date.now()}`,
          payload: {
            orderId: existing.id,
            orderNumber: existing.orderNumber,
            customerName: String(cust.name ?? cust.firstName ?? "Клієнт"),
            amountUah: Math.round(existing.totalPayableMinor / 100),
            provider: "Підтверджено в адмінці",
            adminOrderUrl: `${siteUrl}/admin/orders/${existing.id}`,
          },
          status: "pending",
        },
      })
      .catch(() => {});
  }

  if (
    data.orderStatus === "needs_manual_review" &&
    existing.orderStatus !== "needs_manual_review"
  ) {
    await prisma.outboxEvent
      .create({
        data: {
          eventType: "telegram.notify_incident",
          aggregateType: "order",
          aggregateId: existing.id,
          operationKey: `telegram:manual_review:${existing.id}:${Date.now()}`,
          payload: {
            kind: "manual_review",
            orderId: existing.id,
            orderNumber: existing.orderNumber,
            title: "Замовлення потребує ручної перевірки",
            details: data.note || "Статус переведено у needs_manual_review",
            adminOrderUrl: `${siteUrl}/admin/orders/${existing.id}`,
          },
          status: "pending",
        },
      })
      .catch(() => {});
  }

  if (reservationAction === "committed") {
    const orderItems = await prisma.orderItem.findMany({
      where: { orderId: existing.id },
      select: { variantId: true },
    });
    const variantIds = orderItems
      .map((i) => i.variantId)
      .filter((v): v is string => Boolean(v));
    await enqueueLowStockAlertsIfNeeded(variantIds).catch(() => {});
  }

  void processPendingOutboxEvents(10).catch(() => {});

  return NextResponse.json({ order: updated, reservationAction });
}
