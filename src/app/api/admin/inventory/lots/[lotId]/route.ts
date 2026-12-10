import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  requireAdminApi,
  WAREHOUSE_ROLES,
} from "@/lib/admin-auth";
import { revalidateCatalogCache } from "@/lib/catalog";
import { enqueueLowStockAlertsIfNeeded } from "@/lib/low-stock-alert";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";
import { prisma } from "@/lib/prisma";

const patchLotSchema = z.object({
  deltaQty: z.number().int().min(-10000).max(10000).optional(),
  reason: z
    .enum([
      "production_receipt",
      "return_restock",
      "damage_write_off",
      "manual_adjustment",
    ])
    .optional(),
  note: z.string().trim().max(300).optional(),
  status: z.enum(["active", "quarantine", "expired", "depleted"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ lotId: string }> }
) {
  const authResult = await requireAdminApi(WAREHOUSE_ROLES);
  if (!authResult.ok) return authResult.response;

  const { lotId } = await context.params;
  const existing = await prisma.inventoryLot.findUnique({
    where: { id: lotId },
    include: {
      variant: { select: { sku: true, product: { select: { slug: true } } } },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Lot not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchLotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid adjustment payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const delta = data.deltaQty ?? 0;
  const nextQty = existing.currentQty + delta;
  if (nextQty < 0) {
    return NextResponse.json(
      {
        error: `Cannot reduce lot below 0 (current: ${existing.currentQty}, delta: ${delta})`,
      },
      { status: 400 }
    );
  }

  const nextStatus =
    data.status ??
    (nextQty === 0
      ? "depleted"
      : existing.status === "depleted" && nextQty > 0
        ? "active"
        : existing.status);

  const actorUserId = authResult.user.id.startsWith("staff:")
    ? null
    : authResult.user.id;

  const updated = await prisma.$transaction(async (tx) => {
    const lot = await tx.inventoryLot.update({
      where: { id: existing.id },
      data: {
        currentQty: nextQty,
        status: nextStatus,
      },
    });

    if (delta !== 0) {
      await tx.inventoryLedger.create({
        data: {
          lotId: existing.id,
          variantId: existing.variantId,
          deltaQty: delta,
          reason: data.reason ?? "manual_adjustment",
          note: data.note || null,
          actorUserId,
        },
      });
    }

    return lot;
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "inventory_lot",
    objectId: existing.id,
    action: "inventory.lot_adjust",
    before: { currentQty: existing.currentQty, status: existing.status },
    after: {
      currentQty: updated.currentQty,
      status: updated.status,
      deltaQty: delta,
      reason: data.reason,
      note: data.note,
    },
  });

  revalidateCatalogCache(existing.variant.product.slug);

  if (delta < 0) {
    await enqueueLowStockAlertsIfNeeded([existing.variantId]).catch(() => {});
    void processPendingOutboxEvents(5).catch(() => {});
  }

  return NextResponse.json({ lot: updated });
}
