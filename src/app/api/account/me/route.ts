import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/server-session";

const patchProfileSchema = z.object({
  firstName: z.string().trim().max(80).optional(),
  lastName: z.string().trim().max(80).optional(),
  name: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  birthday: z.string().trim().max(20).optional().nullable(),
  preferredLocale: z.enum(["uk", "en"]).optional(),
  marketingOptIn: z.boolean().optional(),
  // Optional default address quick-update from AccountDrawer
  city: z.string().trim().max(120).optional(),
  npBranch: z.string().trim().max(240).optional(),
  deliveryType: z.enum(["branch", "locker", "courier"]).optional(),
});

function formatDateDots(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${d.getFullYear()}`;
}

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    // Guests are a normal state for this endpoint: answer 200 with user=null so the
    // storefront does not log a 401 console error on every page load.
    return NextResponse.json({ user: null });
  }

  const userId = session.user.id;
  const [user, profile, addresses, wishlist, ritual, certificates, orders] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          image: true,
          role: true,
          accounts: { select: { providerId: true } },
        },
      }),
      prisma.customerProfile.findUnique({ where: { userId } }),
      prisma.customerAddress.findMany({
        where: { userId, deletedAt: null },
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      }),
      prisma.wishlistItem.findMany({
        where: { userId },
        select: { productId: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.ritualProfile.findUnique({ where: { userId } }),
      prisma.giftCertificate.findMany({
        where: { ownerUserId: userId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        where: { userId },
        include: {
          items: true,
          shipments: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;
  const hasGoogle = user.accounts.some((a) => a.providerId === "google");
  const firstName = profile?.firstName ?? "";
  const lastName = profile?.lastName ?? "";
  const combinedName = [firstName, lastName].filter(Boolean).join(" ");

  return NextResponse.json({
    user: {
      id: user.id,
      provider: hasGoogle ? "google" : "email",
      firstName,
      lastName,
      name: combinedName,
      email: user.email,
      emailVerified: user.emailVerified,
      phone: profile?.phone ?? defaultAddr?.recipientPhone ?? "",
      birthday: profile?.birthday ? profile.birthday.toISOString().slice(0, 10) : "",
      preferredLocale: profile?.preferredLocale ?? "uk",
      city: defaultAddr?.cityName ?? "",
      npBranch: defaultAddr?.warehouseName ?? defaultAddr?.streetAddress ?? "",
      deliveryType: defaultAddr?.deliveryType ?? "branch",
    },
    addresses: addresses.map((a) => ({
      id: a.id,
      label: a.label,
      carrier: a.carrier,
      deliveryType: a.deliveryType,
      cityName: a.cityName,
      cityRef: a.cityRef,
      warehouseName: a.warehouseName,
      warehouseRef: a.warehouseRef,
      streetAddress: a.streetAddress,
      recipientName: a.recipientName,
      recipientPhone: a.recipientPhone,
      isDefault: a.isDefault,
    })),
    wishlist: wishlist.map((w) => w.productId),
    ritual: ritual?.answersJson ?? null,
    certificates: certificates.map((c) => ({
      id: c.id,
      code: `••••-${c.codeLast4}`,
      amount: Math.round(c.balanceMinor / 100),
      initialAmount: Math.round(c.initialAmountMinor / 100),
      status: c.status === "active" && c.balanceMinor > 0 ? "active" : "used",
      validUntil: formatDateDots(c.expiresAt),
      titleUk: c.titleUk,
      titleEn: c.titleEn,
    })),
    orders: orders.map((o) => {
      const delivery = (o.deliverySnapshot ?? {}) as Record<string, string>;
      const latestShipment = o.shipments[0];
      const uiStatus =
        o.fulfillmentStatus === "delivered"
          ? "delivered"
          : o.fulfillmentStatus === "shipped"
            ? "shipped"
            : "processing";
      return {
        id: o.orderNumber,
        date: formatDateDots(o.createdAt),
        status: uiStatus,
        trackingNumber: latestShipment?.trackingNumber ?? "",
        city: delivery.city ?? delivery.cityName ?? "",
        branch: delivery.branch ?? delivery.warehouseName ?? "",
        deliveryType: delivery.deliveryType ?? "branch",
        total: Math.round(o.totalPayableMinor / 100),
        itemsSummary: o.items
          .map((i) => `${i.productNameSnapshot} × ${i.quantity}`)
          .join(", "),
      };
    }),
  });
}

export async function PATCH(request: Request) {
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

  const parsed = patchProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const userId = session.user.id;
  const parsedBirthday =
    data.birthday && /^\d{4}-\d{2}-\d{2}$/.test(data.birthday)
      ? new Date(`${data.birthday}T00:00:00.000Z`)
      : data.birthday === "" || data.birthday === null
        ? null
        : undefined;

  await prisma.$transaction(async (tx) => {
    const hasSplitName = data.firstName !== undefined || data.lastName !== undefined;
    const legacyParts = !hasSplitName && data.name !== undefined ? data.name.trim().split(/\s+/) : undefined;
    const firstName = hasSplitName ? data.firstName : legacyParts?.[0];
    const lastName = hasSplitName
      ? data.lastName
      : legacyParts && legacyParts.length > 1
        ? legacyParts.slice(1).join(" ")
        : legacyParts !== undefined
          ? ""
          : undefined;
    const combinedName =
      firstName !== undefined || lastName !== undefined
        ? [firstName ?? "", lastName ?? ""].filter(Boolean).join(" ")
        : data.name;

    if (combinedName !== undefined) {
      await tx.user.update({
        where: { id: userId },
        data: { name: combinedName },
      });
    }

    await tx.customerProfile.upsert({
      where: { userId },
      create: {
        userId,
        firstName: firstName || null,
        lastName: lastName || null,
        phone: data.phone || null,
        birthday: parsedBirthday ?? null,
        preferredLocale: data.preferredLocale ?? "uk",
        marketingOptIn: data.marketingOptIn ?? false,
      },
      update: {
        ...(firstName !== undefined ? { firstName: firstName || null } : {}),
        ...(lastName !== undefined ? { lastName: lastName || null } : {}),
        ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
        ...(parsedBirthday !== undefined ? { birthday: parsedBirthday } : {}),
        ...(data.preferredLocale !== undefined
          ? { preferredLocale: data.preferredLocale }
          : {}),
        ...(data.marketingOptIn !== undefined
          ? { marketingOptIn: data.marketingOptIn }
          : {}),
      },
    });

    if (data.city !== undefined || data.npBranch !== undefined || data.deliveryType !== undefined) {
      const existingDefault = await tx.customerAddress.findFirst({
        where: { userId, deletedAt: null, isDefault: true },
      });

      if (existingDefault) {
        await tx.customerAddress.update({
          where: { id: existingDefault.id },
          data: {
            ...(data.city !== undefined ? { cityName: data.city } : {}),
            ...(data.npBranch !== undefined ? { warehouseName: data.npBranch } : {}),
            ...(data.deliveryType !== undefined ? { deliveryType: data.deliveryType } : {}),
            ...(data.phone !== undefined ? { recipientPhone: data.phone } : {}),
            ...(combinedName !== undefined ? { recipientName: combinedName } : {}),
          },
        });
      } else if (data.city || data.npBranch) {
        await tx.customerAddress.create({
          data: {
            userId,
            isDefault: true,
            carrier: data.deliveryType === "courier" ? "courier" : "nova_poshta",
            deliveryType: data.deliveryType ?? "branch",
            cityName: data.city ?? "",
            warehouseName: data.npBranch ?? "",
            recipientName: combinedName ?? "",
            recipientPhone: data.phone ?? "",
          },
        });
      }
    }
  });

  return NextResponse.json({ ok: true });
}
