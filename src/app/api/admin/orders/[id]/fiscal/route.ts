import crypto from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import { issueCheckboxReceipt } from "@/lib/checkbox";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo-config";

const issueFiscalSchema = z.object({
  type: z.enum(["sale", "return"]).default("sale"),
  returnId: z.string().uuid().optional(),
  paymentMethod: z.enum(["card", "cash"]).default("card"),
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
  const fiscalCode = searchParams.get("receipt") ?? "";

  const order = await prisma.order.findFirst({
    where: UUID_RE.test(id) ? { id } : { orderNumber: id },
    include: {
      items: true,
      fiscalReceipts: {
        where: fiscalCode ? { fiscalCode } : undefined,
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });
  if (!order) {
    return new NextResponse("Order not found", { status: 404 });
  }

  const receipt = order.fiscalReceipts[0];
  const isReturn = receipt?.type === "return";
  const amountUah = Math.round(
    (receipt?.amountMinor ?? order.totalPayableMinor) / 100
  );

  const html = `<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8" />
  <title>Checkbox Тестовий Чек ${escapeHtml(receipt?.fiscalCode ?? "")}</title>
  <style>
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #f5f0e8; padding: 32px; color: #12100e; }
    .receipt { max-width: 340px; margin: 0 auto; background: #fff; border: 1px dashed #12100e; padding: 24px; }
    .center { text-align: center; }
    .hr { border-top: 1px dashed #999; margin: 12px 0; }
    .line { display: flex; justify-content: space-between; font-size: 12px; margin: 6px 0; gap: 12px; }
    .banner { background: #12100e; color: #f5f0e8; padding: 4px 8px; font-size: 11px; font-weight: 700; text-align: center; margin-bottom: 12px; }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="banner">ТЕСТОВИЙ ЧЕК (MOCK / SANDBOX · НЕ ФІСКАЛІЗОВАНО В ДПС)</div>
    <div class="center">
      <strong>SOPHIE BILYNSKA COSMETICS</strong><br/>
      <small>м. Львів, Україна · @sb.cosm</small><br/>
      <small>${isReturn ? "ВИДАТКОВИЙ ЧЕК (ПОВЕРНЕННЯ)" : "ФІСКАЛЬНИЙ ЧЕК ПРОДАЖУ"}</small>
    </div>
    <div class="hr"></div>
    ${order.items
      .map(
        (item) => `<div class="line">
          <span>${escapeHtml(item.productNameSnapshot)} (${item.quantity} шт.)</span>
          <span>${Math.round(item.totalMinor / 100)} ₴</span>
        </div>`
      )
      .join("")}
    <div class="hr"></div>
    <div class="line" style="font-weight:700;font-size:14px;">
      <span>${isReturn ? "ПОВЕРНЕННЯ" : "СУМА"}</span>
      <span>${amountUah} ₴</span>
    </div>
    <div class="hr"></div>
    <div class="center" style="font-size:11px;color:#555;">
      Замовлення: ${escapeHtml(order.orderNumber)}<br/>
      ФН чека: ${escapeHtml(receipt?.fiscalCode ?? "TEST-FN")}<br/>
      Дата: ${escapeHtml((receipt?.issuedAt ?? new Date()).toLocaleString("uk-UA"))}
    </div>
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
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      fiscalReceipts: { orderBy: { createdAt: "desc" } },
      returns: { include: { items: { include: { orderItem: true } } } },
    },
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = issueFiscalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid fiscal request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { type, returnId, paymentMethod } = parsed.data;
  const operationKey =
    type === "sale"
      ? `checkbox:sale:${order.id}`
      : `checkbox:return:${order.id}:${returnId || Date.now()}`;

  // Idempotency: return existing issued sale receipt if already issued
  if (type === "sale") {
    const existingSale = order.fiscalReceipts.find(
      (r) => r.type === "sale" && r.status === "issued"
    );
    if (existingSale) {
      return NextResponse.json({
        receipt: existingSale,
        alreadyIssued: true,
      });
    }
  }

  const targetReturn = returnId
    ? order.returns.find((r) => r.id === returnId)
    : undefined;

  const itemsForReceipt =
    type === "return" && targetReturn && targetReturn.items.length > 0
      ? targetReturn.items.map((ri) => ({
          sku: ri.orderItem.skuSnapshot,
          name: `${ri.orderItem.productNameSnapshot} (${ri.orderItem.variantTitleSnapshot})`,
          quantity: ri.quantity,
          unitPriceMinor: ri.orderItem.unitPriceMinor,
        }))
      : order.items.map((item) => ({
          sku: item.skuSnapshot,
          name: `${item.productNameSnapshot} (${item.variantTitleSnapshot})`,
          quantity: item.quantity,
          unitPriceMinor: item.unitPriceMinor,
        }));

  const amountMinor =
    type === "return" && targetReturn
      ? targetReturn.refundToPaymentMinor || order.totalPayableMinor
      : order.totalPayableMinor;

  // Reuse existing row by operationKey on retry (avoids P2002 after unknown_outcome/failed)
  const existingByOpKey = await prisma.fiscalReceipt.findUnique({
    where: { operationKey },
  });
  if (existingByOpKey?.status === "issued") {
    return NextResponse.json({
      receipt: existingByOpKey,
      alreadyIssued: true,
    });
  }

  // Pre-generate UUID before calling Checkbox (reconciliation-safe)
  const externalReceiptId =
    existingByOpKey?.externalReceiptId || crypto.randomUUID();
  const parentSaleReceipt =
    type === "return"
      ? order.fiscalReceipts.find(
          (r) => r.type === "sale" && r.status === "issued"
        )
      : undefined;

  const pendingRow = existingByOpKey
    ? await prisma.fiscalReceipt.update({
        where: { id: existingByOpKey.id },
        data: {
          status: "pending",
          amountMinor,
          itemsSnapshot: itemsForReceipt as unknown as Prisma.InputJsonValue,
        },
      })
    : await prisma.fiscalReceipt.create({
        data: {
          orderId: order.id,
          paymentId: order.payments[0]?.id ?? null,
          returnId: targetReturn?.id ?? null,
          type,
          parentReceiptId: parentSaleReceipt?.id ?? null,
          provider: "checkbox",
          operationKey,
          externalReceiptId,
          amountMinor,
          itemsSnapshot: itemsForReceipt as unknown as Prisma.InputJsonValue,
          status: "pending",
        },
      });

  const cust = (
    order.customerSnapshot && typeof order.customerSnapshot === "object"
      ? order.customerSnapshot
      : {}
  ) as Record<string, unknown>;

  try {
    const issued = await issueCheckboxReceipt({
      externalReceiptId,
      orderNumber: order.orderNumber,
      type,
      paymentMethod,
      amountMinor,
      items: itemsForReceipt,
      customerEmail: cust.email ? String(cust.email) : null,
    });

    const saved = await prisma.fiscalReceipt.update({
      where: { id: pendingRow.id },
      data: {
        externalReceiptId: issued.externalReceiptId,
        fiscalCode: issued.fiscalCode,
        receiptUrl: issued.receiptUrl,
        status: "issued",
        issuedAt: issued.issuedAt,
      },
    });

    await logAuditEvent({
      actorId: authResult.user.id,
      objectType: "fiscal_receipt",
      objectId: saved.id,
      action: `fiscal.issue_${type}`,
      after: {
        orderNumber: order.orderNumber,
        fiscalCode: saved.fiscalCode,
        mode: issued.mode,
      },
    });

    // Queue & immediately send payment/fiscal receipt email to the customer
    const customerEmail = cust.email ? String(cust.email).trim() : "";
    if (customerEmail) {
      const siteUrl = getSiteUrl();
      const fullReceiptUrl = saved.receiptUrl?.startsWith("http")
        ? saved.receiptUrl
        : `${siteUrl}${saved.receiptUrl ?? ""}`;

      await prisma.outboxEvent.create({
        data: {
          eventType: "email.fiscal_receipt",
          aggregateType: "order",
          aggregateId: order.id,
          operationKey: `email:fiscal:${saved.id}`,
          payload: {
            to: customerEmail,
            orderNumber: order.orderNumber,
            customerName: String(cust.name ?? cust.firstName ?? "Клієнт"),
            type,
            amountUah: Math.round(amountMinor / 100),
            fiscalCode: saved.fiscalCode ?? "TEST-FN",
            receiptUrl: fullReceiptUrl,
            items: itemsForReceipt.map((i) => ({
              name: i.name,
              quantity: i.quantity,
              unitPriceUah: Math.round(i.unitPriceMinor / 100),
            })),
          } as Prisma.InputJsonValue,
          status: "pending",
        },
      });
      processPendingOutboxEvents(5).catch(() => {});
    }

    return NextResponse.json(
      { receipt: saved, mode: issued.mode },
      { status: 201 }
    );
  } catch (err) {
    await prisma.fiscalReceipt.update({
      where: { id: pendingRow.id },
      data: { status: "unknown_outcome" },
    });
    const message =
      err instanceof Error ? err.message : "Checkbox fiscalization error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

const resendCopySchema = z.object({
  receiptId: z.string().uuid(),
  email: z.string().trim().email().max(160).optional(),
});

/**
 * Resends a copy of an existing fiscal receipt to the buyer's email (or an override email).
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: UUID_RE.test(id) ? { id } : { orderNumber: id },
    include: {
      items: true,
      fiscalReceipts: true,
    },
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = resendCopySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Невірний ID чека або email", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const receipt = order.fiscalReceipts.find(
    (r) => r.id === parsed.data.receiptId
  );
  if (!receipt) {
    return NextResponse.json({ error: "Чек не знайдено" }, { status: 404 });
  }

  const cust = (
    order.customerSnapshot && typeof order.customerSnapshot === "object"
      ? order.customerSnapshot
      : {}
  ) as Record<string, unknown>;
  const targetEmail =
    parsed.data.email || (cust.email ? String(cust.email).trim() : "");

  if (!targetEmail) {
    return NextResponse.json(
      { error: "У замовленні відсутній email — вкажіть адресу вручну" },
      { status: 400 }
    );
  }

  const siteUrl = getSiteUrl();
  const fullReceiptUrl = receipt.receiptUrl?.startsWith("http")
    ? receipt.receiptUrl
    : `${siteUrl}${receipt.receiptUrl ?? ""}`;

  await prisma.outboxEvent.create({
    data: {
      eventType: "email.fiscal_receipt",
      aggregateType: "order",
      aggregateId: order.id,
      operationKey: `email:fiscal-copy:${receipt.id}:${Date.now()}`,
      payload: {
        to: targetEmail,
        orderNumber: order.orderNumber,
        customerName: String(
          cust.fullName ?? cust.name ?? cust.firstName ?? "Клієнт"
        ),
        type: receipt.type,
        amountUah: Math.round(receipt.amountMinor / 100),
        fiscalCode: receipt.fiscalCode ?? "TEST-FN",
        receiptUrl: fullReceiptUrl,
        isCopy: true,
        items: order.items.map((item) => ({
          name: `${item.productNameSnapshot} (${item.variantTitleSnapshot})`,
          quantity: item.quantity,
          unitPriceUah: Math.round(item.unitPriceMinor / 100),
        })),
      } as Prisma.InputJsonValue,
      status: "pending",
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "fiscal_receipt",
    objectId: receipt.id,
    action: "fiscal.resend_copy",
    after: { orderNumber: order.orderNumber, to: targetEmail },
  });

  await processPendingOutboxEvents(5);

  return NextResponse.json({ ok: true, sentTo: targetEmail });
}
