import { NextResponse } from "next/server";
import { verifyOrderTrackingToken } from "@/lib/order-token";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/server-session";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("t");

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      shipments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const session = await getServerSession();
  const isOwner = Boolean(session?.user?.id && order.userId === session.user.id);
  const isValidToken = verifyOrderTrackingToken(order.id, order.orderNumber, token);

  if (!isOwner && !isValidToken) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const customer = (order.customerSnapshot ?? {}) as Record<string, string>;
  const delivery = (order.deliverySnapshot ?? {}) as Record<string, string>;
  const latestShipment = order.shipments[0] ?? null;

  return NextResponse.json({
    orderNumber: order.orderNumber,
    createdAt: order.createdAt.toISOString(),
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    currency: order.currency,
    subtotalUah: Math.round(order.subtotalMinor / 100),
    promoDiscountUah: Math.round(order.promoDiscountMinor / 100),
    certificateAppliedUah: Math.round(order.certificateAppliedMinor / 100),
    totalPayableUah: Math.round(order.totalPayableMinor / 100),
    customerEmailMasked: isOwner
      ? customer.email ?? ""
      : maskEmail(customer.email ?? ""),
    delivery: {
      deliveryType: delivery.deliveryType ?? "branch",
      city: delivery.city ?? "",
      branch: delivery.branch ?? "",
      trackingNumber: latestShipment?.trackingNumber ?? null,
    },
    items: order.items.map((i) => ({
      title: i.productNameSnapshot,
      variant: i.variantTitleSnapshot,
      sku: i.skuSnapshot,
      qty: i.quantity,
      totalUah: Math.round(i.totalMinor / 100),
    })),
    isOwner,
    isClaimable: !order.userId,
  });
}
