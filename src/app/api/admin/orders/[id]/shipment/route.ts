import type { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import { createNovaPoshtaWaybill } from "@/lib/nova-poshta";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo-config";

const createShipmentSchema = z.object({
  weightKg: z.number().positive().max(30).optional().default(0.5),
  codAmountUah: z.number().min(0).optional(),
  description: z.string().trim().max(200).optional(),
});

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const tracking = searchParams.get("preview") ?? "";

  const order = await prisma.order.findFirst({
    where: UUID_RE.test(id) ? { id } : { orderNumber: id },
    include: {
      shipments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!order) {
    return new NextResponse("Order not found", { status: 404 });
  }

  const shipment = order.shipments[0];
  const del = (
    order.deliverySnapshot && typeof order.deliverySnapshot === "object"
      ? order.deliverySnapshot
      : {}
  ) as Record<string, unknown>;
  const ttn = tracking || shipment?.trackingNumber || "20450000000000";

  const html = `<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8" />
  <title>Тестове маркування ТТН ${escapeHtml(ttn)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #f5f0e8; padding: 32px; color: #12100e; }
    .label { max-width: 420px; margin: 0 auto; background: #fff; border: 2px solid #12100e; padding: 24px; border-radius: 12px; }
    .badge { display: inline-block; background: #e11d48; color: #fff; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 4px; letter-spacing: 0.08em; }
    .ttn { font-family: ui-monospace, monospace; font-size: 24px; font-weight: 700; letter-spacing: 0.08em; margin: 14px 0; }
    .row { border-top: 1px solid #e5e0d8; padding: 10px 0; font-size: 13px; }
    .muted { color: #666; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; }
    .print-btn { margin-top: 16px; width: 100%; background: #12100e; color: #fff; border: 0; padding: 10px; border-radius: 999px; cursor: pointer; font-size: 12px; }
    @media print { body { background: #fff; padding: 0; } .print-btn { display: none; } }
  </style>
</head>
<body>
  <div class="label">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <strong>NOVA POSHTA · 100×100</strong>
      <span class="badge">TEST / MOCK</span>
    </div>
    <div class="ttn">${escapeHtml(ttn)}</div>
    <div class="row">
      <div class="muted">Відправник</div>
      <div><strong>Sophie Bilynska Cosmetics</strong> · Львів · +380 (63) 179-06-42</div>
    </div>
    <div class="row">
      <div class="muted">Отримувач</div>
      <div><strong>${escapeHtml(String(del.recipientName ?? "Отримувач"))}</strong></div>
      <div>${escapeHtml(String(del.recipientPhone ?? ""))}</div>
      <div>${escapeHtml(String(del.city ?? del.cityName ?? ""))} — ${escapeHtml(String(del.branch ?? del.warehouseName ?? ""))}</div>
    </div>
    <div class="row">
      <div class="muted">Замовлення / Оголошена вартість</div>
      <div>${escapeHtml(order.orderNumber)} · ${Math.round(order.totalPayableMinor / 100)} ₴${
        shipment && shipment.codAmountMinor > 0
          ? ` · Накладний платіж: ${Math.round(shipment.codAmountMinor / 100)} ₴`
          : " · Передплата"
      }</div>
    </div>
    <button class="print-btn" onclick="window.print()">Друкувати маркування</button>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: UUID_RE.test(id) ? { id } : { orderNumber: id },
    include: {
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      shipments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (order.shipments.length > 0) {
    return NextResponse.json(
      {
        error: "ТТН для цього замовлення вже створено",
        shipment: order.shipments[0],
      },
      { status: 409 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = createShipmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid shipment options", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const cust = (
    order.customerSnapshot && typeof order.customerSnapshot === "object"
      ? order.customerSnapshot
      : {}
  ) as Record<string, unknown>;
  const del = (
    order.deliverySnapshot && typeof order.deliverySnapshot === "object"
      ? order.deliverySnapshot
      : {}
  ) as Record<string, unknown>;

  const isCodDefault =
    order.paymentStatus !== "paid" &&
    order.payments[0]?.paymentMethod === "cod";
  const codAmountUah =
    parsed.data.codAmountUah ??
    (isCodDefault ? Math.round(order.totalPayableMinor / 100) : 0);

  const deliveryTypeRaw = String(del.deliveryType ?? "branch");
  const deliveryType: "branch" | "locker" | "courier" =
    deliveryTypeRaw === "courier" || deliveryTypeRaw === "locker"
      ? deliveryTypeRaw
      : "branch";

  try {
    const waybill = await createNovaPoshtaWaybill({
      orderNumber: order.orderNumber,
      recipientName: String(del.recipientName ?? cust.name ?? "Отримувач"),
      recipientPhone: String(del.recipientPhone ?? cust.phone ?? ""),
      deliveryType,
      cityName: String(del.city ?? del.cityName ?? "Київ"),
      cityRef: del.cityRef ? String(del.cityRef) : null,
      warehouseName: String(
        del.branch ?? del.warehouseName ?? "Відділення №1"
      ),
      warehouseRef: del.branchRef ? String(del.branchRef) : null,
      streetRef: del.streetRef ? String(del.streetRef) : null,
      buildingNumber: del.buildingNumber ? String(del.buildingNumber) : null,
      flat: del.flat ? String(del.flat) : null,
      weightKg: parsed.data.weightKg,
      declaredValueUah: Math.round(
        Math.max(0, order.subtotalMinor - order.promoDiscountMinor) / 100
      ),
      codAmountUah,
      description: parsed.data.description,
    });

    const shipment = await prisma.$transaction(async (tx) => {
      const created = await tx.shipment.create({
        data: {
          orderId: order.id,
          carrier: "nova_poshta",
          trackingNumber: waybill.trackingNumber,
          npDocumentRef: waybill.npDocumentRef,
          status: "created",
          codAmountMinor: Math.round(codAmountUah * 100),
          labelPdfUrl: waybill.labelPdfUrl,
          rawPayload: waybill.rawPayload as Prisma.InputJsonValue,
        },
      });

      if (order.fulfillmentStatus === "unfulfilled") {
        await tx.order.update({
          where: { id: order.id },
          data: { fulfillmentStatus: "ready_to_ship" },
        });
      }

      const siteUrl = getSiteUrl();
      const fullLabelUrl = waybill.labelPdfUrl.startsWith("http")
        ? waybill.labelPdfUrl
        : `${siteUrl}${waybill.labelPdfUrl}`;

      await tx.outboxEvent.create({
        data: {
          eventType: "telegram.notify_ttn_created",
          aggregateType: "order",
          aggregateId: order.id,
          operationKey: `telegram:ttn:${created.id}`,
          payload: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            trackingNumber: waybill.trackingNumber,
            recipientName: String(del.recipientName ?? cust.name ?? "Отримувач"),
            recipientPhone: String(del.recipientPhone ?? cust.phone ?? ""),
            city: String(del.city ?? del.cityName ?? "Київ"),
            branch: String(del.branch ?? del.warehouseName ?? "Відділення №1"),
            codAmountUah,
            labelUrl: fullLabelUrl,
            adminOrderUrl: `${siteUrl}/admin/orders/${order.id}`,
            mode: waybill.mode,
          } as Prisma.InputJsonValue,
          status: "pending",
        },
      });

      return created;
    });

    // Dispatch immediately (falls back to outbox retry if Telegram is temporarily unreachable)
    processPendingOutboxEvents(5).catch(() => {});

    await logAuditEvent({
      actorId: authResult.user.id,
      objectType: "shipment",
      objectId: shipment.id,
      action: "shipment.create_ttn",
      after: {
        orderNumber: order.orderNumber,
        trackingNumber: shipment.trackingNumber,
        mode: waybill.mode,
      },
    });

    return NextResponse.json(
      { shipment, mode: waybill.mode },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create Nova Poshta ТТН";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
