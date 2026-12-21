import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getClientIp, hitRateLimit } from "@/lib/rate-limit";
import {
  GUEST_CART_COOKIE,
  getGuestToken,
  getOrCreateGuestToken,
  getServerSession,
  makeVariantId,
  parseVariantId,
} from "@/lib/server-session";

const MAX_LINE_QTY = 50;
const CART_WRITES_PER_IP_MAX = 120;
const CART_WRITES_WINDOW_MS = 10 * 60_000;

function cartRateLimited(request: Request): NextResponse | null {
  const rate = hitRateLimit(`cart:${getClientIp(request)}`, CART_WRITES_PER_IP_MAX, CART_WRITES_WINDOW_MS);
  if (rate.allowed) return null;
  return NextResponse.json(
    { error: "TOO_MANY_REQUESTS" },
    { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
  );
}

const addItemSchema = z.object({
  kind: z.enum(["product", "bundle"]).default("product"),
  id: z.string().trim().min(1).max(120),
  variantIndex: z.number().int().min(0).max(20).default(0),
  qty: z.number().int().min(1).max(50).default(1),
});

const patchCartSchema = z.union([
  z.object({
    action: z.literal("setQty"),
    kind: z.enum(["product", "bundle"]).default("product"),
    id: z.string().trim().min(1).max(120),
    variantIndex: z.number().int().min(0).max(20).default(0),
    qty: z.number().int().min(0).max(50),
  }),
  z.object({
    action: z.literal("applyPromo"),
    code: z.string().trim().min(1).max(64),
  }),
  z.object({
    action: z.literal("clearPromo"),
  }),
]);

async function serializeCart(cartId: string | null) {
  if (!cartId) {
    return { items: [], promoCode: null as string | null };
  }

  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      promoCode: { select: { code: true, isActive: true } },
      items: {
        include: {
          variant: { select: { id: true, isBundle: true } },
        },
        orderBy: { addedAt: "asc" },
      },
    },
  });

  if (!cart || cart.status !== "active") {
    return { items: [], promoCode: null as string | null };
  }

  return {
    items: cart.items.map((row) => {
      const { productId, variantIndex } = parseVariantId(row.variantId);
      return {
        kind: row.variant.isBundle ? ("bundle" as const) : ("product" as const),
        id: productId,
        variantIndex,
        qty: row.quantity,
      };
    }),
    promoCode: cart.promoCode?.isActive ? cart.promoCode.code : null,
  };
}

async function resolveActiveCart(createIfMissing: boolean) {
  const session = await getServerSession();
  if (session?.user) {
    const existing = await prisma.cart.findFirst({
      where: { userId: session.user.id, status: "active" },
      orderBy: { updatedAt: "desc" },
    });
    if (existing) {
      return { cart: existing, setCookieToken: null as string | null };
    }
    if (!createIfMissing) {
      return { cart: null, setCookieToken: null as string | null };
    }
    const created = await prisma.cart.create({
      data: { userId: session.user.id, status: "active" },
    });
    return { cart: created, setCookieToken: null as string | null };
  }

  if (!createIfMissing) {
    const token = await getGuestToken();
    if (!token) return { cart: null, setCookieToken: null as string | null };
    const existing = await prisma.cart.findFirst({
      where: { guestToken: token, status: "active" },
    });
    return { cart: existing, setCookieToken: null as string | null };
  }

  const { token, isNew } = await getOrCreateGuestToken();
  const existing = await prisma.cart.findFirst({
    where: { guestToken: token, status: "active" },
  });
  if (existing) {
    return { cart: existing, setCookieToken: isNew ? token : null };
  }

  // If the previous cart for this guestToken was already merged/converted, issue a fresh token
  const usedBefore = await prisma.cart.findUnique({ where: { guestToken: token } });
  const effectiveToken = usedBefore
    ? (await import("node:crypto")).randomBytes(24).toString("hex")
    : token;

  const created = await prisma.cart.create({
    data: { guestToken: effectiveToken, status: "active" },
  });
  return {
    cart: created,
    setCookieToken: isNew || usedBefore ? effectiveToken : null,
  };
}

function attachGuestCookie(response: NextResponse, token: string | null): NextResponse {
  if (token) {
    response.cookies.set(GUEST_CART_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

export async function GET() {
  const { cart } = await resolveActiveCart(false);
  const data = await serializeCart(cart?.id ?? null);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const limited = cartRateLimited(request);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = addItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const variantId = makeVariantId(
    parsed.data.id,
    parsed.data.kind === "bundle" ? 0 : parsed.data.variantIndex
  );

  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, isActive: true, deletedAt: null },
    select: { id: true },
  });
  if (!variant) {
    return NextResponse.json({ error: "Variant not found" }, { status: 404 });
  }

  const { cart, setCookieToken } = await resolveActiveCart(true);
  if (!cart) {
    return NextResponse.json({ error: "Unable to create cart" }, { status: 500 });
  }

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    create: {
      cartId: cart.id,
      variantId: variant.id,
      quantity: parsed.data.qty,
    },
    update: {
      quantity: { increment: parsed.data.qty },
    },
  });
  // Keep repeated "add" calls within the same per-line limit as setQty / checkout (max 50)
  await prisma.cartItem.updateMany({
    where: { cartId: cart.id, variantId: variant.id, quantity: { gt: MAX_LINE_QTY } },
    data: { quantity: MAX_LINE_QTY },
  });

  const data = await serializeCart(cart.id);
  return attachGuestCookie(NextResponse.json(data), setCookieToken);
}

export async function PATCH(request: Request) {
  const limited = cartRateLimited(request);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { cart, setCookieToken } = await resolveActiveCart(true);
  if (!cart) {
    return NextResponse.json({ error: "Unable to resolve cart" }, { status: 500 });
  }

  if (parsed.data.action === "setQty") {
    const variantId = makeVariantId(
      parsed.data.id,
      parsed.data.kind === "bundle" ? 0 : parsed.data.variantIndex
    );
    if (parsed.data.qty <= 0) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id, variantId },
      });
    } else {
      await prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: cart.id, variantId } },
        create: { cartId: cart.id, variantId, quantity: parsed.data.qty },
        update: { quantity: parsed.data.qty },
      });
    }
  } else if (parsed.data.action === "applyPromo") {
    const normalized = parsed.data.code.trim().toUpperCase();
    const now = new Date();
    const promo = await prisma.promoCode.findFirst({
      where: {
        code: normalized,
        isActive: true,
        AND: [
          { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
          { OR: [{ validTo: null }, { validTo: { gte: now } }] },
        ],
      },
    });
    if (!promo) {
      return attachGuestCookie(
        NextResponse.json({ error: "INVALID_PROMO" }, { status: 404 }),
        setCookieToken
      );
    }
    if (promo.maxUses !== null) {
      const totalUsed = await prisma.promoCodeRedemption.count({
        where: { promoCodeId: promo.id, status: "applied" },
      });
      if (totalUsed >= promo.maxUses) {
        return attachGuestCookie(
          NextResponse.json({ error: "PROMO_LIMIT_REACHED" }, { status: 409 }),
          setCookieToken
        );
      }
    }
    if (promo.maxUsesPerUser !== null && cart.userId) {
      const userUsed = await prisma.promoCodeRedemption.count({
        where: { promoCodeId: promo.id, userId: cart.userId, status: "applied" },
      });
      if (userUsed >= promo.maxUsesPerUser) {
        return attachGuestCookie(
          NextResponse.json({ error: "PROMO_LIMIT_REACHED" }, { status: 409 }),
          setCookieToken
        );
      }
    }
    await prisma.cart.update({
      where: { id: cart.id },
      data: { promoCodeId: promo.id },
    });
  } else if (parsed.data.action === "clearPromo") {
    await prisma.cart.update({
      where: { id: cart.id },
      data: { promoCodeId: null },
    });
  }

  const data = await serializeCart(cart.id);
  return attachGuestCookie(NextResponse.json(data), setCookieToken);
}

export async function DELETE() {
  const { cart } = await resolveActiveCart(false);
  if (cart) {
    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { cartId: cart.id } }),
      prisma.cart.update({ where: { id: cart.id }, data: { promoCodeId: null } }),
    ]);
  }
  return NextResponse.json({ items: [], promoCode: null });
}
