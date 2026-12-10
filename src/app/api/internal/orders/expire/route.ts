import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  releaseOrderDiscounts,
  releaseReservationsForOrder,
} from "@/lib/inventory";
import { prisma } from "@/lib/prisma";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.INTERNAL_CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const hashA = crypto.createHash("sha256").update(authHeader).digest();
  const hashB = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function POST(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const expiredOrders = await prisma.order.findMany({
    where: {
      orderStatus: "new",
      paymentStatus: "unpaid",
      paymentExpiresAt: { lt: now },
    },
    select: { id: true },
    take: 100,
  });

  let expiredCount = 0;
  for (const ord of expiredOrders) {
    const didExpire = await prisma.$transaction(async (tx) => {
      // Atomic guard: never overwrite an order that was paid concurrently
      const updated = await tx.order.updateMany({
        where: {
          id: ord.id,
          orderStatus: "new",
          paymentStatus: "unpaid",
        },
        data: { orderStatus: "cancelled" },
      });
      if (updated.count === 0) return false;

      await releaseReservationsForOrder(tx, ord.id, "expired");
      await releaseOrderDiscounts(tx, ord.id);
      return true;
    });
    if (didExpire) expiredCount += 1;
  }

  return NextResponse.json({ ok: true, expiredOrders: expiredCount });
}
