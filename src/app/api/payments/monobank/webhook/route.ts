import crypto from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import {
  OutOfStockError,
  commitReservationsForOrder,
  releaseReservationsForOrder,
  reserveStockForOrder,
} from "@/lib/inventory";
import { enqueueLowStockAlertsIfNeeded } from "@/lib/low-stock-alert";
import { autoIssueSaleReceiptAndEmail } from "@/lib/order-automation";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo-config";

const monoWebhookSchema = z.object({
  invoiceId: z.string().trim().min(1),
  status: z.enum([
    "created",
    "processing",
    "hold",
    "success",
    "failure",
    "reversed",
    "expired",
  ]),
  amount: z.number().int().nonnegative(),
  reference: z.string().trim().min(1), // orderNumber
});

const PUBKEY_CACHE_TTL_MS = 60 * 60 * 1000;
let cachedPubKeyPem: { pem: string; fetchedAt: number } | null = null;

async function fetchMonobankPubKeyPem(token: string, forceRefresh = false): Promise<string | null> {
  const now = Date.now();
  if (!forceRefresh && cachedPubKeyPem && now - cachedPubKeyPem.fetchedAt < PUBKEY_CACHE_TTL_MS) {
    return cachedPubKeyPem.pem;
  }
  const res = await fetch("https://api.monobank.ua/api/merchant/pubkey", {
    headers: { "X-Token": token },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { key?: string } | null;
  if (!data?.key) return null;
  const pem = Buffer.from(data.key, "base64").toString("utf8");
  cachedPubKeyPem = { pem, fetchedAt: now };
  return pem;
}

async function verifyMonobankSignature(rawBody: string, xSign: string | null): Promise<{ ok: boolean; status: number; error?: string }> {
  const token = process.env.MONOBANK_TOKEN?.trim();
  if (!token) {
    // Unsigned webhooks can mark any order as paid, so skipping X-Sign must be an explicit opt-in
    // for local testing, never an implicit default on staging or preview deployments.
    if (
      process.env.NODE_ENV !== "production" &&
      process.env.MONOBANK_WEBHOOK_SKIP_SIGNATURE === "true"
    ) {
      console.warn("[MONOBANK] MONOBANK_WEBHOOK_SKIP_SIGNATURE=true; skipping X-Sign verification");
      return { ok: true, status: 200 };
    }
    return { ok: false, status: 503, error: "Monobank webhook not configured" };
  }

  if (!xSign) {
    return { ok: false, status: 401, error: "Missing X-Sign header" };
  }

  const verifyWithKey = (pem: string): boolean => {
    try {
      const verifier = crypto.createVerify("SHA256");
      verifier.update(rawBody);
      verifier.end();
      return verifier.verify(pem, xSign, "base64");
    } catch {
      return false;
    }
  };

  try {
    const pem = await fetchMonobankPubKeyPem(token, false);
    if (pem && verifyWithKey(pem)) return { ok: true, status: 200 };

    // Key rotation retry once
    const freshPem = await fetchMonobankPubKeyPem(token, true);
    if (freshPem && verifyWithKey(freshPem)) return { ok: true, status: 200 };

    return { ok: false, status: 401, error: "Invalid X-Sign signature" };
  } catch (err) {
    console.error("[MONOBANK] pubkey verification failed:", err);
    return { ok: false, status: 503, error: "Signature verification unavailable" };
  }
}

interface LockedOrderRow {
  id: string;
  order_number: string;
  order_status: string;
  payment_status: string;
  total_payable_minor: number;
  currency: string;
  user_id: string | null;
}

/**
 * Monobank Acquiring webhook handler with:
 * - ECDSA X-Sign signature verification
 * - Row-level order lock (`FOR UPDATE`) and amount verification
 * - Monotonic payment state transitions & cross-order invoice guard
 * - Late payment recovery with partial-reservation cleanup on OutOfStockError
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const sigCheck = await verifyMonobankSignature(rawBody, request.headers.get("x-sign"));
  if (!sigCheck.ok) {
    return NextResponse.json({ error: sigCheck.error }, { status: sigCheck.status });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = monoWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  const { invoiceId, status, amount, reference } = parsed.data;

  const mappedStatus =
    status === "success"
      ? "succeeded"
      : status === "failure" || status === "expired"
        ? "failed"
        : status === "reversed"
          ? "cancelled"
          : "pending";

  const outcome = await prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw<LockedOrderRow[]>`
      SELECT id, order_number, order_status, payment_status, total_payable_minor, currency, user_id
      FROM orders
      WHERE order_number = ${reference}
      FOR UPDATE
    `;

    const lockedOrder = lockedRows[0];
    if (!lockedOrder) {
      return { kind: "not_found" as const };
    }

    const order = await tx.order.findUnique({
      where: { id: lockedOrder.id },
      include: { items: true },
    });
    if (!order) {
      return { kind: "not_found" as const };
    }

    const existingPayment = await tx.payment.findUnique({
      where: { externalPaymentId: invoiceId },
    });

    if (existingPayment && existingPayment.orderId !== order.id) {
      return { kind: "conflict" as const };
    }

    // Enforce monotonic payment status: never downgrade a succeeded payment to pending/failed
    const effectivePaymentStatus =
      existingPayment?.status === "succeeded" &&
      (mappedStatus === "pending" || mappedStatus === "failed")
        ? "succeeded"
        : mappedStatus;

    if (existingPayment) {
      await tx.payment.update({
        where: { id: existingPayment.id },
        data: {
          status: effectivePaymentStatus,
          rawWebhookPayload: body as Prisma.InputJsonValue,
          ...(effectivePaymentStatus === "succeeded" && !existingPayment.paidAt
            ? { paidAt: new Date() }
            : {}),
        },
      });
    } else {
      await tx.payment.create({
        data: {
          orderId: order.id,
          type: "charge",
          provider: "monopay",
          paymentMethod: "card",
          externalPaymentId: invoiceId,
          status: effectivePaymentStatus,
          amountMinor: amount,
          currency: order.currency,
          rawWebhookPayload: body as Prisma.InputJsonValue,
          paidAt: effectivePaymentStatus === "succeeded" ? new Date() : null,
        },
      });
    }

    if (mappedStatus === "failed" && lockedOrder.payment_status === "unpaid") {
      await releaseReservationsForOrder(tx, order.id, "released");
      return { kind: "ok" as const, didConfirmPaid: false, orderId: order.id, variantIds: [] as string[] };
    }

    if (mappedStatus !== "succeeded" || lockedOrder.payment_status === "paid") {
      return { kind: "ok" as const, didConfirmPaid: false, orderId: order.id, variantIds: [] as string[] };
    }

    // Verify paid amount matches expected order total
    if (amount !== lockedOrder.total_payable_minor) {
      const customer = (order.customerSnapshot ?? {}) as Record<string, string>;
      const delivery = (order.deliverySnapshot ?? {}) as Record<string, string>;
      await tx.order.update({
        where: { id: order.id },
        data: { orderStatus: "needs_manual_review" },
      });
      await tx.outboxEvent.createMany({
        data: [
          {
            eventType: "telegram.notify_new_order",
            aggregateType: "order",
            aggregateId: order.id,
            operationKey: `telegram:amount-mismatch:${order.id}:${invoiceId}`,
            payload: {
              orderNumber: order.orderNumber,
              customerName: customer.fullName ?? "",
              customerPhone: customer.phone ?? "",
              customerEmail: customer.email ?? "",
              deliveryType: delivery.deliveryType ?? "branch",
              city: delivery.city ?? "",
              branch: delivery.branch ?? "",
              paymentMethod: "online",
              totalUah: Math.round(amount / 100),
              items: order.items.map((i) => ({
                title: i.productNameSnapshot,
                variant: i.variantTitleSnapshot,
                qty: i.quantity,
                totalUah: Math.round(i.totalMinor / 100),
              })),
              isGuest: !order.userId,
              warningNote: `НЕВІДПОВІДНІСТЬ СУМИ ОПЛАТИ (${order.orderNumber}): сплачено ${amount} коп., очікувалось ${lockedOrder.total_payable_minor} коп.`,
            } as Prisma.InputJsonValue,
          },
        ],
        skipDuplicates: true,
      });
      return { kind: "ok" as const, didConfirmPaid: false, orderId: order.id, variantIds: [] as string[] };
    }

    // 2. Payment succeeded — commit existing active reservations or attempt late-payment recovery
    const committed = await commitReservationsForOrder(tx, order.id);

    if (!committed) {
      const itemsToReserve = order.items
        .filter((i): i is typeof i & { variantId: string } => Boolean(i.variantId))
        .map((i) => ({ variantId: i.variantId, quantity: i.quantity }));

      try {
        await reserveStockForOrder(tx, {
          orderId: order.id,
          items: itemsToReserve,
          expiresAt: new Date(Date.now() + 5 * 60_000),
        });
        await commitReservationsForOrder(tx, order.id);
      } catch (err) {
        if (err instanceof OutOfStockError) {
          // Clean up any partial reservations created before OutOfStockError
          await releaseReservationsForOrder(tx, order.id, "released");

          const customer = (order.customerSnapshot ?? {}) as Record<string, string>;
          const delivery = (order.deliverySnapshot ?? {}) as Record<string, string>;

          await tx.order.update({
            where: { id: order.id },
            data: {
              orderStatus: "needs_manual_review",
              paymentStatus: "paid",
            },
          });

          await tx.outboxEvent.createMany({
            data: [
              {
                eventType: "telegram.notify_new_order",
                aggregateType: "order",
                aggregateId: order.id,
                operationKey: `telegram:late-payment-oos:${order.id}:${invoiceId}`,
                payload: {
                  orderNumber: order.orderNumber,
                  customerName: customer.fullName ?? "",
                  customerPhone: customer.phone ?? "",
                  customerEmail: customer.email ?? "",
                  deliveryType: delivery.deliveryType ?? "branch",
                  city: delivery.city ?? "",
                  branch: delivery.branch ?? "",
                  paymentMethod: "online",
                  totalUah: Math.round(amount / 100),
                  items: order.items.map((i) => ({
                    title: i.productNameSnapshot,
                    variant: i.variantTitleSnapshot,
                    qty: i.quantity,
                    totalUah: Math.round(i.totalMinor / 100),
                  })),
                  isGuest: !order.userId,
                  warningNote: `ПІЗНЯ ОПЛАТА БЕЗ ЗАЛИШКУ (${order.orderNumber}) — потрібне ручне рішення`,
                } as Prisma.InputJsonValue,
              },
            ],
            skipDuplicates: true,
          });
          return { kind: "ok" as const, didConfirmPaid: false, orderId: order.id, variantIds: [] as string[] };
        }
        throw err;
      }
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        orderStatus: "confirmed",
        paymentStatus: "paid",
        fulfillmentStatus: "ready_to_ship",
      },
    });

    const customer = (order.customerSnapshot ?? {}) as Record<string, string>;
    await tx.outboxEvent.createMany({
      data: [
        {
          eventType: "nova_poshta.create_ttn",
          aggregateType: "order",
          aggregateId: order.id,
          operationKey: `np:create-ttn:${order.id}`,
          payload: {
            orderId: order.id,
            orderNumber: order.orderNumber,
          } as Prisma.InputJsonValue,
          status: "pending",
        },
        {
          eventType: "telegram.notify_payment_paid",
          aggregateType: "order",
          aggregateId: order.id,
          operationKey: `telegram:paid:${order.id}:${invoiceId}`,
          payload: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerName: customer.fullName ?? customer.name ?? "Клієнт",
            amountUah: Math.round(amount / 100),
            provider: "Monobank",
            adminOrderUrl: `${getSiteUrl()}/admin/orders/${order.id}`,
          } as Prisma.InputJsonValue,
          status: "pending",
        },
      ],
      skipDuplicates: true,
    });

    const variantIds = order.items
      .map((i) => i.variantId)
      .filter((v): v is string => Boolean(v));

    return { kind: "ok" as const, didConfirmPaid: true, orderId: order.id, variantIds };
  });

  if (outcome.kind === "not_found") {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (outcome.kind === "conflict") {
    return NextResponse.json({ error: "Invoice belongs to another order" }, { status: 409 });
  }

  after(async () => {
    if (outcome.didConfirmPaid) {
      await autoIssueSaleReceiptAndEmail(outcome.orderId).catch((e) =>
        console.error("[AUTO-FISCAL] Monobank webhook error:", e)
      );
      await enqueueLowStockAlertsIfNeeded(outcome.variantIds).catch(() => {});
    }
    await processPendingOutboxEvents(15).catch((e) =>
      console.error("[OUTBOX] Monobank webhook dispatch error:", e)
    );
  });

  return NextResponse.json({ ok: true });
}
