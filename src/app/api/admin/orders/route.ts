import type {
  FulfillmentStatus,
  OrderPaymentStatus,
  OrderStatus,
  Prisma,
} from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { ORDER_ROLES, requireAdminApi } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") as OrderStatus | null;
  const paymentStatus = searchParams.get(
    "paymentStatus"
  ) as OrderPaymentStatus | null;
  const fulfillmentStatus = searchParams.get(
    "fulfillmentStatus"
  ) as FulfillmentStatus | null;
  const q = (searchParams.get("q") ?? "").trim();

  const where: Prisma.OrderWhereInput = {
    ...(status ? { orderStatus: status } : {}),
    ...(paymentStatus ? { paymentStatus } : {}),
    ...(fulfillmentStatus ? { fulfillmentStatus } : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const orders = await prisma.order.findMany({
    where,
    include: {
      items: {
        select: {
          id: true,
          productNameSnapshot: true,
          variantTitleSnapshot: true,
          quantity: true,
          totalMinor: true,
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          provider: true,
          paymentMethod: true,
          status: true,
          amountMinor: true,
        },
      },
      shipments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          carrier: true,
          trackingNumber: true,
          status: true,
        },
      },
      fiscalReceipts: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          status: true,
          fiscalCode: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ orders });
}
