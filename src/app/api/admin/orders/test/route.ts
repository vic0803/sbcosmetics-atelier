import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import { reserveStockForOrder } from "@/lib/inventory";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const variants = await prisma.productVariant.findMany({
    where: {
      isBundle: false,
      isActive: true,
      deletedAt: null,
      inventoryLots: { some: { status: "active", currentQty: { gt: 0 } } },
    },
    include: {
      translations: { where: { locale: "uk" } },
      product: {
        include: { translations: { where: { locale: "uk" } } },
      },
    },
    take: 2,
  });

  if (variants.length === 0) {
    return NextResponse.json(
      { error: "No in-stock variants found. Run db:seed first." },
      { status: 400 }
    );
  }

  const orderNumber = `SB-TEST-${Date.now().toString().slice(-6)}`;
  const idempotencyKey = `test-order-${crypto.randomUUID()}`;
  const subtotalMinor = variants.reduce((sum, v) => sum + v.priceMinor, 0);
  const paymentExpiresAt = new Date(Date.now() + 30 * 60_000);

  const created = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        idempotencyKey,
        orderStatus: "new",
        paymentStatus: "paid",
        fulfillmentStatus: "unfulfilled",
        currency: "UAH",
        subtotalMinor,
        shippingMinor: 0,
        totalPayableMinor: subtotalMinor,
        paymentExpiresAt,
        customerSnapshot: {
          name: "Олена Коваленко (Тест)",
          email: "test.customer@sbcosmetics.ua",
          phone: "+380 (67) 555-01-99",
        },
        deliverySnapshot: {
          carrier: "nova_poshta",
          deliveryType: "branch",
          city: "Львів",
          branch: "Відділення №12 (вул. Зелена, 115)",
          recipientName: "Олена Коваленко",
          recipientPhone: "+380 (67) 555-01-99",
          comment: "Тестове замовлення для перевірки ТТН, Checkbox та повернень",
        },
        items: {
          create: variants.map((v) => ({
            variantId: v.id,
            isBundle: false,
            productNameSnapshot:
              v.product.translations[0]?.name ?? v.product.slug,
            variantTitleSnapshot: v.translations[0]?.title ?? v.sku,
            skuSnapshot: v.sku,
            unitPriceMinor: v.priceMinor,
            quantity: 1,
            totalMinor: v.priceMinor,
          })),
        },
        payments: {
          create: {
            type: "charge",
            provider: "monopay",
            paymentMethod: "card",
            externalPaymentId: `MOCK-MONO-${crypto.randomBytes(4).toString("hex")}`,
            status: "succeeded",
            amountMinor: subtotalMinor,
            currency: "UAH",
            paidAt: new Date(),
          },
        },
      },
    });

    await reserveStockForOrder(tx, {
      orderId: order.id,
      items: variants.map((v) => ({ variantId: v.id, quantity: 1 })),
      expiresAt: paymentExpiresAt,
    });

    await tx.outboxEvent.create({
      data: {
        eventType: "telegram.notify_new_order",
        aggregateType: "order",
        aggregateId: order.id,
        operationKey: `telegram:new_order:${order.id}`,
        payload: {
          orderNumber: order.orderNumber,
          totalUah: Math.round(subtotalMinor / 100),
          customerName: "Олена Коваленко (Тест)",
        },
        status: "pending",
      },
    });

    return order;
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "order",
    objectId: created.orderNumber,
    action: "order.create_test",
    after: { orderId: created.id, totalMinor: subtotalMinor },
  });

  return NextResponse.json({ order: created }, { status: 201 });
}
