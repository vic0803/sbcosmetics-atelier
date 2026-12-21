import crypto from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { issueCheckboxReceipt } from "./checkbox";
import {
  createNovaPoshtaWaybill,
  findNovaPoshtaWaybillByOrderNumber,
} from "./nova-poshta";
import { prisma } from "./prisma";
import { getSiteUrl } from "./seo-config";

/**
 * Automatically creates a Nova Poshta ТТН for an order if one does not already exist,
 * updates `fulfillmentStatus = ready_to_ship`, and enqueues `telegram.notify_ttn_created`.
 * When `isRetry` is true, reconciles against Nova Poshta first to prevent duplicate ТТНs.
 */
export async function autoCreateShipmentAndNotify(
  orderId: string,
  options?: { isRetry?: boolean }
): Promise<string | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      shipments: { take: 1 },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!order) return null;
  if (order.shipments.length > 0) {
    return order.shipments[0]?.trackingNumber ?? null;
  }

  const cust = (
    order.customerSnapshot && typeof order.customerSnapshot === "object"
      ? order.customerSnapshot
      : {}
  ) as Record<string, unknown>;
  const del = (
    order.deliverySnapshot && typeof order.deliverySnapshot === "object"
      ? order.deliverySnapshot
      : {}
  ) as Record<string, unknown>;

  const isCod =
    order.paymentStatus !== "paid" &&
    order.payments[0]?.paymentMethod === "cod";
  const codAmountUah = isCod ? Math.round(order.totalPayableMinor / 100) : 0;

  const deliveryTypeRaw = String(del.deliveryType ?? "branch");
  const deliveryType: "branch" | "locker" | "courier" =
    deliveryTypeRaw === "courier" || deliveryTypeRaw === "locker"
      ? deliveryTypeRaw
      : "branch";

  const reconciled = options?.isRetry
    ? await findNovaPoshtaWaybillByOrderNumber(order.orderNumber)
    : null;

  const waybill =
    reconciled ??
    (await createNovaPoshtaWaybill({
      orderNumber: order.orderNumber,
      recipientName: String(
        del.recipientName ?? cust.fullName ?? cust.name ?? "Отримувач"
      ),
      recipientPhone: String(del.recipientPhone ?? cust.phone ?? ""),
      deliveryType,
      cityName: String(del.city ?? del.cityName ?? "Київ"),
      cityRef: del.cityRef ? String(del.cityRef) : null,
      warehouseName: String(del.branch ?? del.warehouseName ?? "Відділення №1"),
      warehouseRef: del.branchRef ? String(del.branchRef) : null,
      streetRef: del.streetRef ? String(del.streetRef) : null,
      buildingNumber: del.buildingNumber ? String(del.buildingNumber) : null,
      flat: del.flat ? String(del.flat) : null,
      weightKg: 0.5,
      declaredValueUah: Math.round(
        Math.max(0, order.subtotalMinor - order.promoDiscountMinor) / 100
      ),
      codAmountUah,
    }));

  const savedTracking = await prisma.$transaction(async (tx) => {
    const existing = await tx.shipment.findFirst({
      where: { orderId: order.id },
      select: { trackingNumber: true },
    });
    if (existing) {
      return existing.trackingNumber;
    }

    const shipment = await tx.shipment.create({
      data: {
        orderId: order.id,
        carrier: "nova_poshta",
        trackingNumber: waybill.trackingNumber,
        npDocumentRef: waybill.npDocumentRef,
        status: "created",
        codAmountMinor: Math.round(codAmountUah * 100),
        labelPdfUrl: waybill.labelPdfUrl,
        rawPayload: waybill.rawPayload as Prisma.InputJsonValue,
      },
    });

    if (order.fulfillmentStatus === "unfulfilled") {
      await tx.order.update({
        where: { id: order.id },
        data: { fulfillmentStatus: "ready_to_ship" },
      });
    }

    await tx.outboxEvent.create({
      data: {
        eventType: "telegram.notify_ttn_created",
        aggregateType: "order",
        aggregateId: order.id,
        operationKey: `telegram:ttn:${shipment.id}`,
        payload: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          trackingNumber: waybill.trackingNumber,
          recipientName: String(
            del.recipientName ?? cust.fullName ?? cust.name ?? "Отримувач"
          ),
          recipientPhone: String(del.recipientPhone ?? cust.phone ?? ""),
          city: String(del.city ?? del.cityName ?? "Київ"),
          branch: String(del.branch ?? del.warehouseName ?? "Відділення №1"),
          codAmountUah,
          labelUrl: waybill.labelPdfUrl,
          adminOrderUrl: "",
          mode: waybill.mode,
        } as Prisma.InputJsonValue,
        status: "pending",
      },
    });

    return waybill.trackingNumber;
  });

  return savedTracking;
}

/**
 * Automatically issues a Checkbox ПРРО sale receipt for a paid order (idempotently)
 * and enqueues `email.fiscal_receipt` to the buyer's email.
 */
export async function autoIssueSaleReceiptAndEmail(orderId: string): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      fiscalReceipts: { where: { type: "sale", status: "issued" }, take: 1 },
    },
  });
  if (!order || order.fiscalReceipts.length > 0) return;

  const operationKey = `checkbox:sale:${order.id}`;
  const existingReceipt = await prisma.fiscalReceipt.findUnique({
    where: { operationKey },
  });
  if (existingReceipt?.status === "issued") return;

  const externalReceiptId =
    existingReceipt?.externalReceiptId || crypto.randomUUID();
  const itemsForReceipt = order.items.map((item) => ({
    sku: item.skuSnapshot,
    name: `${item.productNameSnapshot} (${item.variantTitleSnapshot})`,
    quantity: item.quantity,
    unitPriceMinor: item.unitPriceMinor,
  }));

  const pendingRow = existingReceipt
    ? await prisma.fiscalReceipt.update({
        where: { id: existingReceipt.id },
        data: {
          status: "pending",
          amountMinor: order.totalPayableMinor,
          itemsSnapshot: itemsForReceipt as unknown as Prisma.InputJsonValue,
        },
      })
    : await prisma.fiscalReceipt.create({
        data: {
          orderId: order.id,
          paymentId: order.payments[0]?.id ?? null,
          type: "sale",
          provider: "checkbox",
          operationKey,
          externalReceiptId,
          amountMinor: order.totalPayableMinor,
          itemsSnapshot: itemsForReceipt as unknown as Prisma.InputJsonValue,
          status: "pending",
        },
      });

  const cust = (
    order.customerSnapshot && typeof order.customerSnapshot === "object"
      ? order.customerSnapshot
      : {}
  ) as Record<string, unknown>;
  const customerEmail = cust.email ? String(cust.email).trim() : "";

  try {
    const issued = await issueCheckboxReceipt({
      externalReceiptId,
      orderNumber: order.orderNumber,
      type: "sale",
      paymentMethod: "card",
      amountMinor: order.totalPayableMinor,
      items: itemsForReceipt,
      customerEmail: customerEmail || null,
    });

    const saved = await prisma.fiscalReceipt.update({
      where: { id: pendingRow.id },
      data: {
        externalReceiptId: issued.externalReceiptId,
        fiscalCode: issued.fiscalCode,
        receiptUrl: issued.receiptUrl,
        status: "issued",
        issuedAt: issued.issuedAt,
      },
    });

    if (customerEmail) {
      const siteUrl = getSiteUrl();
      const fullReceiptUrl = saved.receiptUrl?.startsWith("http")
        ? saved.receiptUrl
        : `${siteUrl}${saved.receiptUrl ?? ""}`;

      await prisma.outboxEvent.create({
        data: {
          eventType: "email.fiscal_receipt",
          aggregateType: "order",
          aggregateId: order.id,
          operationKey: `email:fiscal:${saved.id}`,
          payload: {
            to: customerEmail,
            orderNumber: order.orderNumber,
            customerName: String(
              cust.fullName ?? cust.name ?? cust.firstName ?? "Клієнт"
            ),
            type: "sale",
            amountUah: Math.round(order.totalPayableMinor / 100),
            fiscalCode: saved.fiscalCode ?? "TEST-FN",
            receiptUrl: fullReceiptUrl,
            items: itemsForReceipt.map((i) => ({
              name: i.name,
              quantity: i.quantity,
              unitPriceUah: Math.round(i.unitPriceMinor / 100),
            })),
          } as Prisma.InputJsonValue,
          status: "pending",
        },
      });
    }
  } catch (err) {
    await prisma.fiscalReceipt.update({
      where: { id: pendingRow.id },
      data: { status: "unknown_outcome" },
    });
    console.error("[AUTO-FISCAL] Failed to issue receipt:", err);
  }
}
