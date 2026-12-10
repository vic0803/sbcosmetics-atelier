import {
  AdminOrdersClient,
  type AdminOrderRow,
} from "@/components/admin/AdminOrdersClient";
import { ORDER_ROLES, requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const admin = await requireAdminPage(ORDER_ROLES);
  if (!admin) return null;

  const orders = await prisma.order.findMany({
    include: {
      items: {
        select: {
          productNameSnapshot: true,
          quantity: true,
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          provider: true,
          paymentMethod: true,
        },
      },
      shipments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          trackingNumber: true,
        },
      },
      fiscalReceipts: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          fiscalCode: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const rows: AdminOrderRow[] = orders.map((o) => {
    const cust = (
      o.customerSnapshot && typeof o.customerSnapshot === "object"
        ? o.customerSnapshot
        : {}
    ) as Record<string, unknown>;
    const pay = o.payments[0];
    const itemsCount = o.items.reduce((sum, i) => sum + i.quantity, 0);

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      orderStatus: o.orderStatus,
      paymentStatus: o.paymentStatus,
      fulfillmentStatus: o.fulfillmentStatus,
      totalPayableUah: Math.round(o.totalPayableMinor / 100),
      currency: o.currency,
      customerName: String(cust.name ?? cust.firstName ?? "Гість"),
      customerPhone: String(cust.phone ?? ""),
      customerEmail: String(cust.email ?? ""),
      itemsCount,
      firstItemTitle: o.items[0]?.productNameSnapshot ?? "—",
      paymentSummary: pay ? `${pay.provider} · ${pay.paymentMethod}` : "—",
      trackingNumber: o.shipments[0]?.trackingNumber ?? null,
      fiscalCode: o.fiscalReceipts[0]?.fiscalCode ?? null,
      createdAt: o.createdAt.toISOString(),
    };
  });

  return <AdminOrdersClient initialOrders={rows} />;
}
