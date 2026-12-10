import { NextResponse } from "next/server";
import { ORDER_ROLES, requireAdminApi } from "@/lib/admin-auth";
import { getNovaPoshtaMode } from "@/lib/nova-poshta";
import { prisma } from "@/lib/prisma";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const url = new URL(request.url);
  const requestedTtn = url.searchParams.get("ttn")?.trim() || null;

  const order = await prisma.order.findFirst({
    where: UUID_RE.test(id) ? { id } : { orderNumber: id },
    include: {
      shipments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const shipment = requestedTtn
    ? order.shipments.find((s) => s.trackingNumber === requestedTtn)
    : order.shipments[0];

  if (!shipment?.trackingNumber) {
    return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
  }

  if (getNovaPoshtaMode() !== "live") {
    return NextResponse.json(
      {
        error: "PDF накладна доступна лише у LIVE-режимі Нової Пошти",
        trackingNumber: shipment.trackingNumber,
      },
      { status: 404 }
    );
  }

  const apiKey = process.env.NOVA_POSHTA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "NOVA_POSHTA_API_KEY is not configured" },
      { status: 503 }
    );
  }

  const upstreamUrl = `https://my.novaposhta.ua/orders/printMarking100x100/orders[]/${encodeURIComponent(shipment.trackingNumber)}/type/pdf/apiKey/${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(upstreamUrl, {
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Nova Poshta label fetch failed (${res.status})` },
        { status: 502 }
      );
    }

    const pdfBytes = await res.arrayBuffer();
    return new NextResponse(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="ttn-${shipment.trackingNumber}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[NP LABEL PROXY] Failed:", err);
    return NextResponse.json(
      { error: "Failed to fetch Nova Poshta label PDF" },
      { status: 504 }
    );
  }
}
