import type { CustomerRow } from "@/components/admin/AdminCrmClient";
import { AdminCustomersClient } from "@/components/admin/AdminCustomersClient";
import { ORDER_ROLES, requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const admin = await requireAdminPage(ORDER_ROLES);
  if (!admin) return null;

  const [users, guestOrders] = await Promise.all([
    prisma.user.findMany({
      where: { deletedAt: null },
      include: {
        profile: true,
        addresses: {
          where: { deletedAt: null },
          take: 2,
          select: { cityName: true, warehouseName: true },
        },
        ritualProfiles: { select: { id: true }, take: 1 },
        orders: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            orderNumber: true,
            totalPayableMinor: true,
            paymentStatus: true,
            orderStatus: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
    prisma.order.findMany({
      where: { userId: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        totalPayableMinor: true,
        paymentStatus: true,
        orderStatus: true,
        customerSnapshot: true,
        deliverySnapshot: true,
        createdAt: true,
      },
      take: 150,
    }),
  ]);

  const registeredCustomers: CustomerRow[] = users.map((u) => {
    const totalSpentMinor = u.orders
      .filter((o) => o.paymentStatus === "paid")
      .reduce((s, o) => s + o.totalPayableMinor, 0);

    return {
      id: u.id,
      kind: "registered",
      name: u.name,
      email: u.email,
      phone: u.profile?.phone ?? "",
      ordersCount: u.orders.length,
      totalSpentUah: Math.round(totalSpentMinor / 100),
      hasRitualQuiz: u.ritualProfiles.length > 0,
      defaultAddress: u.addresses[0]
        ? `${u.addresses[0].cityName} — ${u.addresses[0].warehouseName}`
        : null,
      notesInternal: u.profile?.notesInternal ?? "",
      recentOrders: u.orders.slice(0, 5).map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        totalUah: Math.round(o.totalPayableMinor / 100),
        status: o.orderStatus,
      })),
      createdAt: u.createdAt.toISOString(),
    };
  });

  const guestMap = new Map<string, CustomerRow>();
  for (const o of guestOrders) {
    const cust = (
      o.customerSnapshot && typeof o.customerSnapshot === "object"
        ? o.customerSnapshot
        : {}
    ) as Record<string, unknown>;
    const del = (
      o.deliverySnapshot && typeof o.deliverySnapshot === "object"
        ? o.deliverySnapshot
        : {}
    ) as Record<string, unknown>;

    const email = String(cust.email ?? "").trim().toLowerCase();
    const phone = String(cust.phone ?? "").trim();
    const name = String(cust.name ?? cust.firstName ?? "Гість").trim();
    const key = email || phone || o.orderNumber;
    const paidMinor = o.paymentStatus === "paid" ? o.totalPayableMinor : 0;
    const addressStr =
      del.city || del.branch
        ? `${String(del.city ?? "")}${del.branch ? ` — ${String(del.branch)}` : ""}`
        : null;

    const existing = guestMap.get(key);
    if (existing) {
      existing.ordersCount += 1;
      existing.totalSpentUah += Math.round(paidMinor / 100);
      if (existing.recentOrders.length < 5) {
        existing.recentOrders.push({
          id: o.id,
          orderNumber: o.orderNumber,
          totalUah: Math.round(o.totalPayableMinor / 100),
          status: o.orderStatus,
        });
      }
    } else {
      guestMap.set(key, {
        id: `guest:${key}`,
        kind: "guest",
        name,
        email,
        phone,
        ordersCount: 1,
        totalSpentUah: Math.round(paidMinor / 100),
        hasRitualQuiz: false,
        defaultAddress: addressStr,
        notesInternal: "",
        recentOrders: [
          {
            id: o.id,
            orderNumber: o.orderNumber,
            totalUah: Math.round(o.totalPayableMinor / 100),
            status: o.orderStatus,
          },
        ],
        createdAt: o.createdAt.toISOString(),
      });
    }
  }

  return (
    <AdminCustomersClient
      initialCustomers={[
        ...registeredCustomers,
        ...Array.from(guestMap.values()),
      ]}
    />
  );
}
