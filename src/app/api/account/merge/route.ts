import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  GUEST_CART_COOKIE,
  getGuestToken,
  getServerSession,
  parseVariantId,
} from "@/lib/server-session";

const mergeSchema = z.object({
  mergeId: z.string().trim().min(4).max(128),
  wishlist: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
  ritualAnswers: z.record(z.string(), z.unknown()).optional(),
});

interface LockedGuestCartRow {
  id: string;
  status: string;
  promo_code_id: string | null;
}

/**
 * Atomic, idempotent guest -> authenticated user merge (Slice 1 invariant):
 * Locks the guest cart row with `SELECT ... FOR UPDATE`, checks `status = 'active'`,
 * merges quantities via `ON CONFLICT DO UPDATE`, transitions `carts.status` to `'merged'`,
 * and records `merge_logs` all inside a single PostgreSQL transaction.
 * Concurrent second tabs sending a different `mergeId` see `status = 'merged'` and no-op.
 */
export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = mergeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const userId = session.user.id;
  const guestToken = await getGuestToken();
  const { mergeId, wishlist, ritualAnswers } = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    // 1. Ensure user has an active cart
    let userCart = await tx.cart.findFirst({
      where: { userId, status: "active" },
      orderBy: { updatedAt: "desc" },
    });
    if (!userCart) {
      userCart = await tx.cart.create({
        data: { userId, status: "active" },
      });
    }

    // 2. Check idempotency log for this mergeId
    const existingLog = await tx.mergeLog.findUnique({
      where: { mergeId },
    });

    let mergedCartItems = false;

    if (!existingLog && guestToken) {
      // 3. Row-level lock on the guest cart prevents double-merge from concurrent tabs
      const lockedRows = await tx.$queryRaw<LockedGuestCartRow[]>`
        SELECT id, status::text AS status, promo_code_id
        FROM carts
        WHERE guest_token = ${guestToken}
        FOR UPDATE
      `;
      const guestCart = lockedRows[0];

      if (guestCart && guestCart.status === "active" && guestCart.id !== userCart.id) {
        await tx.$executeRaw`
          INSERT INTO cart_items (id, cart_id, variant_id, quantity, added_at, updated_at)
          SELECT gen_random_uuid(), ${userCart.id}::uuid, variant_id, quantity, added_at, NOW()
          FROM cart_items
          WHERE cart_id = ${guestCart.id}::uuid
          ON CONFLICT (cart_id, variant_id)
          DO UPDATE SET
            quantity = cart_items.quantity + EXCLUDED.quantity,
            updated_at = NOW()
        `;

        if (!userCart.promoCodeId && guestCart.promo_code_id) {
          await tx.cart.update({
            where: { id: userCart.id },
            data: { promoCodeId: guestCart.promo_code_id },
          });
        }

        await tx.cart.update({
          where: { id: guestCart.id },
          data: {
            status: "merged",
            mergedIntoCartId: userCart.id,
            mergedAt: new Date(),
          },
        });

        mergedCartItems = true;
      }

      // Record mergeId idempotently
      await tx.$executeRaw`
        INSERT INTO merge_logs (merge_id, user_id, guest_token, merged_at)
        VALUES (${mergeId}, ${userId}, ${guestToken}, NOW())
        ON CONFLICT (merge_id) DO NOTHING
      `;

      // Migrate guest ritual profile if user doesn't have one yet
      const guestRitual = await tx.ritualProfile.findUnique({
        where: { guestToken },
      });
      if (guestRitual) {
        const userRitual = await tx.ritualProfile.findUnique({ where: { userId } });
        if (!userRitual) {
          await tx.ritualProfile.update({
            where: { id: guestRitual.id },
            data: { userId, guestToken: null },
          });
        } else {
          await tx.ritualProfile.delete({ where: { id: guestRitual.id } });
        }
      }
    }

    // 4. Merge guest wishlist product IDs safely
    if (wishlist && wishlist.length > 0) {
      const validProducts = await tx.product.findMany({
        where: { id: { in: wishlist } },
        select: { id: true },
      });
      if (validProducts.length > 0) {
        await tx.wishlistItem.createMany({
          data: validProducts.map((p) => ({ userId, productId: p.id })),
          skipDuplicates: true,
        });
      }
    }

    // 5. Save guest ritual answers if provided and user has none yet
    if (ritualAnswers) {
      const existingRitual = await tx.ritualProfile.findUnique({ where: { userId } });
      if (!existingRitual) {
        await tx.ritualProfile.create({
          data: {
            userId,
            quizVersion: "v1",
            answersJson: ritualAnswers as Prisma.InputJsonValue,
          },
        });
      }
    }

    // 6. Verified-email guest order claim (UC-010): link past guest orders matching this verified email
    let claimedOrderCount = 0;
    const verifiedEmail = session.user.emailVerified
      ? session.user.email.trim().toLowerCase()
      : null;

    if (verifiedEmail) {
      const claimable = await tx.$queryRaw<
        Array<{
          id: string;
          customer_snapshot: Prisma.JsonValue;
          delivery_snapshot: Prisma.JsonValue;
        }>
      >`
        SELECT id, customer_snapshot, delivery_snapshot
        FROM orders
        WHERE user_id IS NULL
          AND LOWER(customer_snapshot->>'email') = ${verifiedEmail}
        ORDER BY created_at DESC
        FOR UPDATE
      `;

      if (claimable.length > 0) {
        const ids = claimable.map((r) => r.id);
        await tx.order.updateMany({
          where: { id: { in: ids }, userId: null },
          data: { userId },
        });
        claimedOrderCount = claimable.length;

        // Backfill empty profile & default address from the most recent claimed order
        const latest = claimable[0];
        const cust = (latest.customer_snapshot ?? {}) as Record<string, string>;
        const deliv = (latest.delivery_snapshot ?? {}) as Record<string, string>;

        const existingProfile = await tx.customerProfile.findUnique({ where: { userId } });
        if (!existingProfile?.firstName && cust.firstName) {
          const fullName = [cust.firstName, cust.lastName].filter(Boolean).join(" ");
          await tx.user.update({ where: { id: userId }, data: { name: fullName } });
          await tx.customerProfile.upsert({
            where: { userId },
            create: {
              userId,
              firstName: cust.firstName || null,
              lastName: cust.lastName || null,
              phone: cust.phone || null,
            },
            update: {
              firstName: existingProfile?.firstName || cust.firstName || null,
              lastName: existingProfile?.lastName || cust.lastName || null,
              phone: existingProfile?.phone || cust.phone || null,
            },
          });
        }

        const existingAddress = await tx.customerAddress.findFirst({
          where: { userId, deletedAt: null },
        });
        if (!existingAddress && deliv.city) {
          const deliveryType =
            deliv.deliveryType === "locker" || deliv.deliveryType === "courier"
              ? deliv.deliveryType
              : "branch";
          await tx.customerAddress.create({
            data: {
              userId,
              isDefault: true,
              carrier: deliveryType === "courier" ? "courier" : "nova_poshta",
              deliveryType,
              cityName: deliv.city,
              cityRef: deliv.cityRef || null,
              warehouseName: deliv.branch || "",
              warehouseRef: deliv.branchRef || null,
              recipientName: deliv.recipientName || cust.fullName || "",
              recipientPhone: deliv.recipientPhone || cust.phone || "",
            },
          });
        }
      }
    }

    const hydratedCart = await tx.cart.findUnique({
      where: { id: userCart.id },
      include: {
        promoCode: { select: { code: true, isActive: true } },
        items: {
          include: { variant: { select: { id: true, isBundle: true } } },
          orderBy: { addedAt: "asc" },
        },
      },
    });

    const userWishlist = await tx.wishlistItem.findMany({
      where: { userId },
      select: { productId: true },
      orderBy: { createdAt: "desc" },
    });

    return {
      mergedCartItems,
      claimedOrderCount,
      cart: {
        items:
          hydratedCart?.items.map((row) => {
            const { productId, variantIndex } = parseVariantId(row.variantId);
            return {
              kind: row.variant.isBundle ? ("bundle" as const) : ("product" as const),
              id: productId,
              variantIndex,
              qty: row.quantity,
            };
          }) ?? [],
        promoCode: hydratedCart?.promoCode?.isActive ? hydratedCart.promoCode.code : null,
      },
      wishlist: userWishlist.map((w) => w.productId),
    };
  });

  const response = NextResponse.json(result);
  if (guestToken) {
    response.cookies.delete(GUEST_CART_COOKIE);
  }
  return response;
}
