import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/server-session";

const createAddressSchema = z.object({
  label: z.string().trim().max(80).optional().nullable(),
  carrier: z.enum(["nova_poshta", "ukrposhta", "courier"]).default("nova_poshta"),
  deliveryType: z.enum(["branch", "locker", "courier"]).default("branch"),
  cityName: z.string().trim().min(1).max(120),
  cityRef: z.string().trim().max(64).optional().nullable(),
  warehouseName: z.string().trim().max(240).default(""),
  warehouseRef: z.string().trim().max(64).optional().nullable(),
  streetAddress: z.string().trim().max(240).optional().nullable(),
  recipientName: z.string().trim().max(120).optional().default(""),
  recipientPhone: z.string().trim().max(40).optional().default(""),
  isDefault: z.boolean().default(false),
});

const patchAddressSchema = createAddressSchema.partial().extend({
  id: z.string().uuid(),
});

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const addresses = await prisma.customerAddress.findMany({
    where: { userId: session.user.id, deletedAt: null },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ addresses });
}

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

  const parsed = createAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const userId = session.user.id;
  const isCourier = parsed.data.deliveryType === "courier";
  if (isCourier && !parsed.data.streetAddress?.trim()) {
    return NextResponse.json(
      { error: "Вкажіть вулицю та номер будинку для кур'єрської доставки" },
      { status: 400 }
    );
  }
  if (!isCourier && !parsed.data.warehouseName.trim()) {
    return NextResponse.json(
      {
        error:
          parsed.data.deliveryType === "locker"
            ? "Оберіть поштомат Нової Пошти"
            : "Оберіть відділення Нової Пошти",
      },
      { status: 400 }
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const [existingCount, profile] = await Promise.all([
      tx.customerAddress.count({ where: { userId, deletedAt: null } }),
      tx.customerProfile.findUnique({ where: { userId } }),
    ]);
    const shouldBeDefault = parsed.data.isDefault || existingCount === 0;

    if (shouldBeDefault) {
      await tx.customerAddress.updateMany({
        where: { userId, deletedAt: null, isDefault: true },
        data: { isDefault: false },
      });
    }

    const fallbackName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ");
    return tx.customerAddress.create({
      data: {
        userId,
        label: parsed.data.label ?? null,
        carrier: isCourier ? "courier" : "nova_poshta",
        deliveryType: parsed.data.deliveryType,
        cityName: parsed.data.cityName,
        cityRef: parsed.data.cityRef ?? null,
        warehouseName: isCourier ? "" : parsed.data.warehouseName,
        warehouseRef: parsed.data.warehouseRef ?? null,
        streetAddress: isCourier ? (parsed.data.streetAddress ?? "") : null,
        recipientName: parsed.data.recipientName || fallbackName,
        recipientPhone: parsed.data.recipientPhone || profile?.phone || "",
        isDefault: shouldBeDefault,
      },
    });
  });

  return NextResponse.json({ address: created }, { status: 201 });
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

  const parsed = patchAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { id, ...rest } = parsed.data;
  const userId = session.user.id;

  const existing = await prisma.customerAddress.findFirst({
    where: { id, userId, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json({ error: "Address not found" }, { status: 404 });
  }

  const effectiveType = rest.deliveryType ?? existing.deliveryType;
  const isCourier = effectiveType === "courier";
  const isOnlyDefaultToggle =
    Object.keys(rest).length === 1 && rest.isDefault !== undefined;

  if (!isOnlyDefaultToggle) {
    const nextStreet = rest.streetAddress ?? existing.streetAddress;
    const nextWarehouse = rest.warehouseName ?? existing.warehouseName;
    if (isCourier && !nextStreet?.trim()) {
      return NextResponse.json(
        { error: "Вкажіть вулицю та номер будинку для кур'єрської доставки" },
        { status: 400 }
      );
    }
    if (!isCourier && !nextWarehouse?.trim()) {
      return NextResponse.json(
        {
          error:
            effectiveType === "locker"
              ? "Оберіть поштомат Нової Пошти"
              : "Оберіть відділення Нової Пошти",
        },
        { status: 400 }
      );
    }
  }

  const normalizedUpdate = isOnlyDefaultToggle
    ? { isDefault: rest.isDefault }
    : {
        ...rest,
        carrier: isCourier ? ("courier" as const) : ("nova_poshta" as const),
        ...(isCourier
          ? { warehouseName: "" }
          : { streetAddress: null }),
      };

  const updated = await prisma.$transaction(async (tx) => {
    if (rest.isDefault) {
      await tx.customerAddress.updateMany({
        where: { userId, deletedAt: null, isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }
    return tx.customerAddress.update({
      where: { id },
      data: normalizedUpdate,
    });
  });

  return NextResponse.json({ address: updated });
}

export async function DELETE(request: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing address id" }, { status: 400 });
  }

  const existing = await prisma.customerAddress.findFirst({
    where: { id, userId: session.user.id, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json({ error: "Address not found" }, { status: 404 });
  }

  await prisma.customerAddress.update({
    where: { id },
    data: { deletedAt: new Date(), isDefault: false },
  });

  return NextResponse.json({ ok: true });
}
