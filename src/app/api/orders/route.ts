import { Prisma } from "@/generated/prisma/client";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import {
  OutOfStockError,
  commitReservationsForOrder,
  reserveStockForOrder,
} from "@/lib/inventory";
import {
  isValidBuildingNumber,
  isValidFlatNumber,
} from "@/lib/courier-address";
import { enqueueLowStockAlertsIfNeeded } from "@/lib/low-stock-alert";
import { getNovaPoshtaMode } from "@/lib/nova-poshta";
import { autoCreateShipmentAndNotify } from "@/lib/order-automation";
import { createOrderTrackingToken } from "@/lib/order-token";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";
import { isStrictUaMobilePhone, normalizeUaPhoneE164 } from "@/lib/phone";
import {
  emailFieldSchema,
  extractFieldErrors,
  uaPhoneFieldSchema,
  ukFirstNameSchema,
  ukLastNameSchema,
} from "@/lib/validation";
import { prisma } from "@/lib/prisma";
import {
  ORDER_NUMBER_ATTEMPTS,
  generateOrderNumber,
  isOrderNumberCollision,
} from "@/lib/order-number";
import { getClientIp, hitRateLimit } from "@/lib/rate-limit";
import {
  getGuestToken,
  getServerSession,
  hashCertificateCode,
  makeVariantId,
} from "@/lib/server-session";

const createOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(6).max(128),
  firstName: ukFirstNameSchema,
  lastName: ukLastNameSchema,
  email: emailFieldSchema,
  phone: uaPhoneFieldSchema,
  deliveryType: z.enum(["branch", "locker", "courier"]).default("branch"),
  city: z.string().trim().min(1).max(120),
  cityRef: z.string().trim().max(64).optional().nullable(),
  branch: z.string().trim().min(1).max(240),
  branchRef: z.string().trim().max(64).optional().nullable(),
  streetRef: z.string().trim().max(64).optional().nullable(),
  buildingNumber: z.string().trim().max(32).optional().nullable(),
  flat: z.string().trim().max(32).optional().nullable(),
  saveAsDefaultAddress: z.boolean().optional(),
  paymentMethod: z.enum(["apple-monobank", "card", "cod"]),
  promoCode: z.string().trim().max(64).optional().nullable(),
  certificateCode: z.string().trim().max(64).optional().nullable(),
  items: z
    .array(
      z.object({
        kind: z.enum(["product", "bundle"]).default("product"),
        id: z.string().trim().min(1).max(120),
        variantIndex: z.number().int().min(0).max(20).default(0),
        qty: z.number().int().min(1).max(50),
      })
    )
    .min(1)
    .max(50),
});

const ORDERS_PER_IP_WINDOW_MS = 10 * 60_000;
const ORDERS_PER_IP_MAX = 10;

export async function POST(request: Request) {
  const rate = hitRateLimit(
    `orders:${getClientIp(request)}`,
    ORDERS_PER_IP_MAX,
    ORDERS_PER_IP_WINDOW_MS
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "TOO_MANY_REQUESTS" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        fieldErrors: extractFieldErrors(parsed.error),
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = {
    ...parsed.data,
    phone: normalizeUaPhoneE164(parsed.data.phone),
  };

  if (!isStrictUaMobilePhone(data.phone)) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        fieldErrors: { phone: "phone.uaInvalid" },
      },
      { status: 400 }
    );
  }

  // Strict server-side Nova Poshta directory validation when live mode is active
  if (getNovaPoshtaMode() === "live") {
    if (!data.cityRef?.trim()) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", fieldErrors: { city: "city.required" } },
        { status: 400 }
      );
    }
    if (data.deliveryType === "courier") {
      if (!data.streetRef?.trim()) {
        return NextResponse.json(
          { error: "VALIDATION_ERROR", fieldErrors: { street: "street.required" } },
          { status: 400 }
        );
      }
      if (!data.buildingNumber?.trim()) {
        return NextResponse.json(
          { error: "VALIDATION_ERROR", fieldErrors: { building: "building.required" } },
          { status: 400 }
        );
      }
      if (!isValidBuildingNumber(data.buildingNumber)) {
        return NextResponse.json(
          { error: "VALIDATION_ERROR", fieldErrors: { building: "building.invalid" } },
          { status: 400 }
        );
      }
      if (data.flat?.trim() && !isValidFlatNumber(data.flat)) {
        return NextResponse.json(
          { error: "VALIDATION_ERROR", fieldErrors: { flat: "flat.invalid" } },
          { status: 400 }
        );
      }
    } else if (!data.branchRef?.trim()) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          fieldErrors: {
            branch: data.deliveryType === "locker" ? "locker.required" : "branch.required",
          },
        },
        { status: 400 }
      );
    }
  }
  const session = await getServerSession();
  const userId = session?.user?.id ?? null;
  const guestToken = await getGuestToken();
  const baseUrl = process.env.BETTER_AUTH_URL || "http://localhost:3001";

  // 1. Idempotency check: repeating the same key returns the existing order
  const replayExistingOrder = async () => {
    const existingOrder = await prisma.order.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
      include: { items: true },
    });
    if (!existingOrder) return null;
    const token = createOrderTrackingToken(existingOrder.id, existingOrder.orderNumber);
    return NextResponse.json({
      id: existingOrder.id,
      orderNumber: existingOrder.orderNumber,
      status: existingOrder.orderStatus,
      totalUah: Math.round(existingOrder.totalPayableMinor / 100),
      trackingUrl: `/orders/${existingOrder.orderNumber}?t=${token}`,
      itemsSummary: existingOrder.items
        .map((i) => `${i.productNameSnapshot} × ${i.quantity}`)
        .join(", "),
      idempotentReplay: true,
    });
  };
  const replay = await replayExistingOrder();
  if (replay) return replay;

  const normalizedEmail = data.email.trim().toLowerCase();
  const fullName = `${data.firstName} ${data.lastName}`.trim();
  const isCod = data.paymentMethod === "cod";
  const paymentExpiresAt = isCod ? null : new Date(Date.now() + 30 * 60_000);
  const reservationExpiresAt = paymentExpiresAt ?? new Date(Date.now() + 7 * 24 * 60 * 60_000);

  try {
    const runOrderTransaction = () => prisma.$transaction(async (tx) => {
      // 2. Load authoritative server-side variant prices & translations
      const requestedPairs = data.items.map((item) => ({
        variantId: makeVariantId(item.id, item.kind === "bundle" ? 0 : item.variantIndex),
        quantity: item.qty,
      }));
      const uniqueVariantIds = Array.from(new Set(requestedPairs.map((p) => p.variantId)));

      const dbVariants = await tx.productVariant.findMany({
        where: { id: { in: uniqueVariantIds }, isActive: true, deletedAt: null },
        include: {
          translations: { where: { locale: "uk" } },
          product: { include: { translations: { where: { locale: "uk" } } } },
        },
      });
      const variantMap = new Map(dbVariants.map((v) => [v.id, v]));

      let subtotalMinor = 0;
      const lineSnapshots: Array<{
        variantId: string;
        isBundle: boolean;
        productNameSnapshot: string;
        variantTitleSnapshot: string;
        skuSnapshot: string;
        unitPriceMinor: number;
        quantity: number;
        totalMinor: number;
      }> = [];

      for (const reqLine of requestedPairs) {
        const v = variantMap.get(reqLine.variantId);
        if (!v) {
          throw new OutOfStockError(reqLine.variantId, reqLine.quantity, 0);
        }
        const lineTotal = v.priceMinor * reqLine.quantity;
        subtotalMinor += lineTotal;
        lineSnapshots.push({
          variantId: v.id,
          isBundle: v.isBundle,
          productNameSnapshot: v.product.translations[0]?.name ?? v.product.slug,
          variantTitleSnapshot: v.translations[0]?.title ?? "",
          skuSnapshot: v.sku,
          unitPriceMinor: v.priceMinor,
          quantity: reqLine.quantity,
          totalMinor: lineTotal,
        });
      }

      // 3. Server-side promo code validation with row lock & usage limit enforcement
      let promoDiscountMinor = 0;
      let appliedPromoId: string | null = null;
      if (data.promoCode) {
        const normalizedCode = data.promoCode.trim().toUpperCase();
        const lockedPromos = await tx.$queryRaw<
          Array<{
            id: string;
            discount_type: string;
            discount_value: number;
            min_order_minor: number;
            max_uses: number | null;
            max_uses_per_user: number | null;
          }>
        >`
          SELECT id, discount_type, discount_value, min_order_minor, max_uses, max_uses_per_user
          FROM promo_codes
          WHERE code = ${normalizedCode}
            AND is_active = true
            AND (valid_from IS NULL OR valid_from <= NOW())
            AND (valid_to IS NULL OR valid_to >= NOW())
          FOR UPDATE
        `;
        const promo = lockedPromos[0];
        if (promo && subtotalMinor >= promo.min_order_minor) {
          let withinLimits = true;
          if (promo.max_uses !== null) {
            const totalUsed = await tx.promoCodeRedemption.count({
              where: { promoCodeId: promo.id, status: "applied" },
            });
            if (totalUsed >= promo.max_uses) {
              withinLimits = false;
            }
          }
          if (withinLimits && promo.max_uses_per_user !== null) {
            const perUserRows = await tx.$queryRaw<Array<{ cnt: bigint }>>`
              SELECT COUNT(*)::bigint AS cnt
              FROM promo_code_redemptions pcr
              JOIN orders o ON o.id = pcr.order_id
              WHERE pcr.promo_code_id = ${promo.id}
                AND pcr.status = 'applied'
                AND (
                  (${userId}::text IS NOT NULL AND pcr.user_id = ${userId})
                  OR LOWER(o.customer_snapshot->>'email') = ${normalizedEmail}
                )
            `;
            const perUserUsed = Number(perUserRows[0]?.cnt ?? 0);
            if (perUserUsed >= promo.max_uses_per_user) {
              withinLimits = false;
            }
          }

          if (withinLimits) {
            appliedPromoId = promo.id;
            const rawDiscount =
              promo.discount_type === "percent"
                ? Math.round((subtotalMinor * promo.discount_value) / 100)
                : promo.discount_value;
            promoDiscountMinor = Math.max(0, Math.min(subtotalMinor, rawDiscount));
          }
        }
      }

      // 4. Optional gift certificate redemption with FOR UPDATE lock to prevent double-spend
      let certificateAppliedMinor = 0;
      let appliedCertId: string | null = null;
      const afterPromoMinor = Math.max(0, subtotalMinor - promoDiscountMinor);
      if (data.certificateCode && afterPromoMinor > 0) {
        const codeHash = hashCertificateCode(data.certificateCode);
        const lockedCerts = await tx.$queryRaw<
          Array<{
            id: string;
            status: string;
            balance_minor: number;
            expires_at: Date;
            owner_user_id: string | null;
          }>
        >`
          SELECT id, status, balance_minor, expires_at, owner_user_id
          FROM gift_certificates
          WHERE code_hash = ${codeHash}
          FOR UPDATE
        `;
        const cert = lockedCerts[0];
        if (
          cert &&
          cert.status === "active" &&
          cert.balance_minor > 0 &&
          cert.expires_at >= new Date() &&
          (!cert.owner_user_id || cert.owner_user_id === userId)
        ) {
          appliedCertId = cert.id;
          certificateAppliedMinor = Math.min(afterPromoMinor, cert.balance_minor);
        }
      }

      // Prorate promoDiscountMinor across order lines so returns & fiscal receipts are exact
      const lineDiscounts: number[] = [];
      let allocatedDiscountSum = 0;
      for (let idx = 0; idx < lineSnapshots.length; idx++) {
        if (promoDiscountMinor <= 0 || subtotalMinor <= 0) {
          lineDiscounts.push(0);
        } else if (idx === lineSnapshots.length - 1) {
          lineDiscounts.push(Math.max(0, promoDiscountMinor - allocatedDiscountSum));
        } else {
          const share = Math.round(
            (promoDiscountMinor * lineSnapshots[idx].totalMinor) / subtotalMinor
          );
          const clamped = Math.min(lineSnapshots[idx].totalMinor, Math.max(0, share));
          lineDiscounts.push(clamped);
          allocatedDiscountSum += clamped;
        }
      }

      const totalPayableMinor = Math.max(0, afterPromoMinor - certificateAppliedMinor);
      // Auto-confirm & enqueue ТТН immediately ONLY for COD, 100%-certificate orders,
      // or in non-production when explicitly enabled via ALLOW_UNPAID_AUTO_TTN=true.
      // Online orders without payment confirmation must NEVER auto-ship in production.
      const allowUnpaidAutoTtn =
        process.env.NODE_ENV !== "production" &&
        process.env.ALLOW_UNPAID_AUTO_TTN === "true";
      const autoConfirm = isCod || totalPayableMinor === 0 || allowUnpaidAutoTtn;

      // 5. Create order header & line item snapshots
      const orderNumber = generateOrderNumber();
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          idempotencyKey: data.idempotencyKey,
          orderStatus: autoConfirm ? "confirmed" : "new",
          paymentStatus: totalPayableMinor === 0 ? "paid" : "unpaid",
          fulfillmentStatus: autoConfirm ? "ready_to_ship" : "unfulfilled",
          currency: "UAH",
          subtotalMinor,
          promoDiscountMinor,
          certificateAppliedMinor,
          shippingMinor: 0,
          totalPayableMinor,
          customerSnapshot: {
            firstName: data.firstName,
            lastName: data.lastName,
            fullName,
            email: normalizedEmail,
            phone: data.phone,
          } as Prisma.InputJsonValue,
          deliverySnapshot: {
            recipientFirstName: data.firstName,
            recipientLastName: data.lastName,
            recipientName: fullName,
            recipientPhone: data.phone,
            deliveryType: data.deliveryType,
            city: data.city,
            cityRef: data.cityRef ?? null,
            branch: data.branch,
            branchRef: data.branchRef ?? null,
            streetRef: data.streetRef ?? null,
            buildingNumber: data.buildingNumber ?? null,
            flat: data.flat ?? null,
          } as Prisma.InputJsonValue,
          paymentExpiresAt,
          items: {
            create: lineSnapshots.map((l, idx) => ({
              variantId: l.variantId,
              isBundle: l.isBundle,
              productNameSnapshot: l.productNameSnapshot,
              variantTitleSnapshot: l.variantTitleSnapshot,
              skuSnapshot: l.skuSnapshot,
              unitPriceMinor: l.unitPriceMinor,
              discountAllocatedMinor: lineDiscounts[idx] ?? 0,
              quantity: l.quantity,
              totalMinor: l.totalMinor,
            })),
          },
        },
        include: { items: true },
      });

      // 6. Atomically reserve FEFO inventory lots (expands bundles + locks in deterministic order)
      await reserveStockForOrder(tx, {
        orderId: order.id,
        items: requestedPairs,
        expiresAt: reservationExpiresAt,
      });

      // Commit reservation immediately for auto-confirmed orders
      if (autoConfirm) {
        await commitReservationsForOrder(tx, order.id);
      }

      // 7. Record payment attempt
      await tx.payment.create({
        data: {
          orderId: order.id,
          type: "charge",
          provider: isCod ? "none" : data.paymentMethod === "apple-monobank" ? "monopay" : "liqpay",
          paymentMethod: isCod ? "cod" : data.paymentMethod === "apple-monobank" ? "apple_pay" : "card",
          status: totalPayableMinor === 0 ? "succeeded" : "pending",
          amountMinor: totalPayableMinor,
          currency: "UAH",
          paidAt: totalPayableMinor === 0 ? new Date() : null,
        },
      });

      // 8. Record promo & certificate ledger transactions
      if (appliedPromoId) {
        await tx.promoCodeRedemption.create({
          data: {
            promoCodeId: appliedPromoId,
            orderId: order.id,
            userId,
            status: "applied",
          },
        });
      }

      if (appliedCertId && certificateAppliedMinor > 0) {
        const updatedCert = await tx.giftCertificate.update({
          where: { id: appliedCertId },
          data: { balanceMinor: { decrement: certificateAppliedMinor } },
        });
        if (updatedCert.balanceMinor <= 0) {
          await tx.giftCertificate.update({
            where: { id: appliedCertId },
            data: { status: "redeemed" },
          });
        }
        await tx.giftCertificateTransaction.create({
          data: {
            certificateId: appliedCertId,
            orderId: order.id,
            type: "redeem",
            deltaMinor: -certificateAppliedMinor,
            operationKey: `order-cert-redeem:${order.id}`,
          },
        });
      }

      // 9. Auto-save profile & default delivery address for authenticated user (unless unchecked)
      if (userId) {
        const shouldSaveToProfile = data.saveAsDefaultAddress !== false;
        if (shouldSaveToProfile) {
          await tx.user.update({
            where: { id: userId },
            data: { name: fullName },
          });
          await tx.customerProfile.upsert({
            where: { userId },
            create: {
              userId,
              firstName: data.firstName,
              lastName: data.lastName,
              phone: data.phone,
            },
            update: {
              firstName: data.firstName,
              lastName: data.lastName,
              phone: data.phone,
            },
          });

          const existingForType = await tx.customerAddress.findFirst({
            where: {
              userId,
              deletedAt: null,
              deliveryType: data.deliveryType,
            },
          });

          await tx.customerAddress.updateMany({
            where: { userId, deletedAt: null, isDefault: true },
            data: { isDefault: false },
          });

          const addrData = {
            isDefault: true,
            carrier: (data.deliveryType === "courier" ? "courier" : "nova_poshta") as
              | "courier"
              | "nova_poshta",
            deliveryType: data.deliveryType,
            cityName: data.city,
            cityRef: data.cityRef ?? null,
            warehouseName: data.deliveryType === "courier" ? "" : data.branch,
            warehouseRef:
              data.deliveryType === "courier"
                ? (data.streetRef ?? null)
                : (data.branchRef ?? null),
            streetAddress: data.deliveryType === "courier" ? data.branch : null,
            recipientName: fullName,
            recipientPhone: data.phone,
          };

          if (existingForType) {
            await tx.customerAddress.update({
              where: { id: existingForType.id },
              data: addrData,
            });
          } else {
            await tx.customerAddress.create({
              data: { userId, ...addrData },
            });
          }
        }

        await tx.cart.updateMany({
          where: { userId, status: "active" },
          data: { status: "converted" },
        });
      } else if (guestToken) {
        await tx.cart.updateMany({
          where: { guestToken, status: "active" },
          data: { status: "converted" },
        });
      }

      // 10. Enqueue decoupled outbox events in the EXACT same PostgreSQL transaction
      const trackingToken = createOrderTrackingToken(order.id, order.orderNumber);
      const trackingPath = `/orders/${order.orderNumber}?t=${trackingToken}`;
      const trackingUrl = `${baseUrl}${trackingPath}`;

      const itemLinesForNotify = lineSnapshots.map((l) => ({
        title: l.productNameSnapshot,
        variant: l.variantTitleSnapshot,
        qty: l.quantity,
        totalUah: Math.round(l.totalMinor / 100),
      }));

      await tx.outboxEvent.createMany({
        data: [
          ...(autoConfirm
            ? [
                {
                  eventType: "nova_poshta.create_ttn",
                  aggregateType: "order",
                  aggregateId: order.id,
                  operationKey: `np:create-ttn:${order.id}`,
                  payload: {
                    orderId: order.id,
                    orderNumber: order.orderNumber,
                  } as Prisma.InputJsonValue,
                },
              ]
            : []),
          {
            eventType: "telegram.notify_new_order",
            aggregateType: "order",
            aggregateId: order.id,
            operationKey: `telegram:new-order:${order.id}`,
            payload: {
              orderNumber: order.orderNumber,
              customerName: fullName,
              customerPhone: data.phone,
              customerEmail: normalizedEmail,
              deliveryType: data.deliveryType,
              city: data.city,
              branch: data.branch,
              paymentMethod: isCod ? "cod" : "online",
              totalUah: Math.round(totalPayableMinor / 100),
              items: itemLinesForNotify,
              isGuest: !userId,
            } as Prisma.InputJsonValue,
          },
          {
            eventType: "email.order_confirmed",
            aggregateType: "order",
            aggregateId: order.id,
            operationKey: `email:order-confirmed:${order.id}`,
            payload: {
              to: normalizedEmail,
              orderNumber: order.orderNumber,
              customerName: data.firstName,
              customerFullName: fullName,
              customerPhone: data.phone,
              deliveryType: data.deliveryType,
              paymentMethod: data.paymentMethod,
              totalUah: Math.round(totalPayableMinor / 100),
              city: data.city,
              branch: data.branch,
              trackingUrl,
              orderDate: new Date().toISOString(),
              items: itemLinesForNotify,
            } as Prisma.InputJsonValue,
          },
          {
            eventType: "sync_to_twenty_crm",
            aggregateType: "order",
            aggregateId: order.id,
            operationKey: `twenty:order-created:${order.id}`,
            payload: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              email: normalizedEmail,
              totalMinor: totalPayableMinor,
            } as Prisma.InputJsonValue,
          },
        ],
      });

      return { order, trackingPath, autoConfirm };
    });

    // The order number is a random 5-digit suffix, so a unique collision is expected after a few
    // hundred orders per year. Each retry re-runs the whole transaction with a fresh number.
    let created: Awaited<ReturnType<typeof runOrderTransaction>> | undefined;
    for (let attempt = 1; !created; attempt++) {
      try {
        created = await runOrderTransaction();
      } catch (err) {
        if (isOrderNumberCollision(err) && attempt < ORDER_NUMBER_ATTEMPTS) continue;
        throw err;
      }
    }

    // For auto-confirmed orders, try creating the Nova Poshta draft ТТН right away so
    // the tracking number appears immediately on the confirmation screen, /orders/[orderNumber],
    // /account, and Nova Poshta cabinet. If this attempt fails, the durable `nova_poshta.create_ttn`
    // outbox event remains queued for automatic retry in `after()`.
    let trackingNumber: string | null = null;
    if (created.autoConfirm) {
      const ttnOpKey = `np:create-ttn:${created.order.id}`;
      // Atomically claim the outbox event before inline ТТН creation so cron cannot duplicate it
      const claimed = await prisma.outboxEvent.updateMany({
        where: { operationKey: ttnOpKey, status: "pending" },
        data: { status: "processing", attempts: { increment: 1 } },
      });
      if (claimed.count > 0) {
        try {
          trackingNumber = await autoCreateShipmentAndNotify(created.order.id);
          await prisma.outboxEvent.updateMany({
            where: { operationKey: ttnOpKey },
            data: { status: "succeeded", lastError: null },
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          await prisma.outboxEvent.updateMany({
            where: { operationKey: ttnOpKey },
            data: {
              status: "pending",
              lastError: message.slice(0, 1000),
              nextRunAt: new Date(Date.now() + 15_000),
            },
          });
          console.error("[ORDER-AUTOMATION] Inline ТТН creation failed (outbox will retry):", err);
        }
      }
    }

    // Dispatch remaining post-order automation (Telegram, Email, low-stock alerts, outbox retry)
    // asynchronously via Next.js `after()`.
    const variantIds = created.order.items
      .map((i) => i.variantId)
      .filter((v): v is string => Boolean(v));

    after(async () => {
      try {
        await enqueueLowStockAlertsIfNeeded(variantIds);
        await processPendingOutboxEvents(15);
      } catch (err) {
        console.error("[ORDER-AUTOMATION] Post-order dispatch error:", err);
      }
    });

    return NextResponse.json(
      {
        id: created.order.id,
        orderNumber: created.order.orderNumber,
        status: created.order.orderStatus,
        paymentStatus: created.order.paymentStatus,
        totalUah: Math.round(created.order.totalPayableMinor / 100),
        trackingNumber: trackingNumber ?? "",
        trackingUrl: created.trackingPath,
        itemsSummary: created.order.items
          .map((i) => `${i.productNameSnapshot} × ${i.quantity}`)
          .join(", "),
      },
      { status: 201 }
    );
  } catch (err) {
    // Two concurrent submits with the same idempotency key: the loser replays the winner's order
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002" &&
      !isOrderNumberCollision(err)
    ) {
      const concurrentReplay = await replayExistingOrder();
      if (concurrentReplay) return concurrentReplay;
    }
    if (err instanceof OutOfStockError) {
      return NextResponse.json(
        {
          error: "OUT_OF_STOCK",
          variantId: err.variantId,
          requested: err.requested,
          available: err.available,
        },
        { status: 409 }
      );
    }
    console.error("[POST /api/orders] Failed:", err);
    return NextResponse.json({ error: "ORDER_CREATION_FAILED" }, { status: 500 });
  }
}
