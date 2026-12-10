import { notFound } from "next/navigation";
import {
  AdminOrderDetailClient,
  type AdminOrderDetailData,
} from "@/components/admin/AdminOrderDetailClient";
import { ORDER_ROLES, requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdminPage(ORDER_ROLES);
  if (!admin) return null;

  const { id } = await params;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const order = await prisma.order.findFirst({
    where: isUuid ? { id } : { orderNumber: id },
    include: {
      items: {
        include: {
          allocations: {
            include: { lot: { select: { lotCode: true } } },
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
        include: { lot: { select: { lotCode: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) notFound();

  const outboxEvents = await prisma.outboxEvent.findMany({
    where: { aggregateId: order.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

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

  const initial: AdminOrderDetailData = {
    id: order.id,
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    currency: order.currency,
    subtotalUah: Math.round(order.subtotalMinor / 100),
    promoDiscountUah: Math.round(order.promoDiscountMinor / 100),
    certificateAppliedUah: Math.round(order.certificateAppliedMinor / 100),
    shippingUah: Math.round(order.shippingMinor / 100),
    totalPayableUah: Math.round(order.totalPayableMinor / 100),
    createdAt: order.createdAt.toISOString(),
    paymentExpiresAt: order.paymentExpiresAt?.toISOString() ?? null,
    customer: {
      name: String(cust.name ?? cust.firstName ?? "Гість"),
      email: String(cust.email ?? ""),
      phone: String(cust.phone ?? ""),
    },
    delivery: {
      carrier: String(del.carrier ?? "nova_poshta"),
      deliveryType: String(del.deliveryType ?? "branch"),
      city: String(del.city ?? del.cityName ?? ""),
      warehouse: String(del.branch ?? del.warehouseName ?? ""),
      streetAddress: String(del.streetAddress ?? ""),
      recipientName: String(del.recipientName ?? ""),
      recipientPhone: String(del.recipientPhone ?? ""),
      comment: String(del.comment ?? ""),
    },
    items: order.items.map((item) => ({
      id: item.id,
      productName: item.productNameSnapshot,
      variantTitle: item.variantTitleSnapshot,
      sku: item.skuSnapshot,
      unitPriceUah: Math.round(item.unitPriceMinor / 100),
      quantity: item.quantity,
      totalUah: Math.round(item.totalMinor / 100),
      lots: item.allocations.map((a) => ({
        lotCode: a.lot.lotCode,
        quantity: a.quantity,
      })),
    })),
    payments: order.payments.map((p) => ({
      id: p.id,
      type: p.type,
      provider: p.provider,
      paymentMethod: p.paymentMethod,
      externalPaymentId: p.externalPaymentId,
      status: p.status,
      amountUah: Math.round(p.amountMinor / 100),
      paidAt: p.paidAt?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
    })),
    shipments: order.shipments.map((s) => ({
      id: s.id,
      carrier: s.carrier,
      trackingNumber: s.trackingNumber,
      status: s.status,
      codAmountUah: Math.round(s.codAmountMinor / 100),
      labelPdfUrl: s.labelPdfUrl,
    })),
    fiscalReceipts: order.fiscalReceipts.map((r) => ({
      id: r.id,
      type: r.type,
      provider: r.provider,
      fiscalCode: r.fiscalCode,
      receiptUrl: r.receiptUrl,
      amountUah: Math.round(r.amountMinor / 100),
      status: r.status,
      issuedAt: r.issuedAt?.toISOString() ?? null,
    })),
    returns: order.returns.map((ret) => ({
      id: ret.id,
      status: ret.status,
      reason: ret.reason,
      refundUah: Math.round(ret.refundToPaymentMinor / 100),
      itemsCount: ret.items.reduce((s, i) => s + i.quantity, 0),
      createdAt: ret.createdAt.toISOString(),
    })),
    reservations: order.stockReservations.map((r) => ({
      id: r.id,
      variantId: r.variantId,
      lotCode: r.lot?.lotCode ?? "—",
      quantity: r.quantity,
      status: r.status,
      expiresAt: r.expiresAt.toISOString(),
    })),
    outboxEvents: outboxEvents.map((ev) => ({
      id: ev.id,
      eventType: ev.eventType,
      status: ev.status,
      attempts: ev.attempts,
      lastError: ev.lastError,
      createdAt: ev.createdAt.toISOString(),
    })),
  };

  return <AdminOrderDetailClient initialOrder={initial} />;
}
