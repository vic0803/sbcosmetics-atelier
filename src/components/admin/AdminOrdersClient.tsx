"use client";

import {
  AlertTriangle,
  ArrowRight,
  CreditCard,
  Plus,
  Search,
  ShoppingCart,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  totalPayableUah: number;
  currency: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  itemsCount: number;
  firstItemTitle: string;
  paymentSummary: string;
  trackingNumber: string | null;
  fiscalCode: string | null;
  createdAt: string;
}

const ORDER_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  new: { label: "Нове", cls: "bg-sky-900/10 text-sky-900" },
  confirmed: { label: "Підтверджено", cls: "bg-emerald-900/10 text-emerald-900" },
  packing: { label: "Пакування", cls: "bg-amber-900/10 text-amber-900" },
  completed: { label: "Виконано", cls: "bg-[#12100E] text-[#FBF8F3]" },
  cancelled: { label: "Скасовано", cls: "bg-red-900/10 text-red-800" },
  needs_manual_review: {
    label: "Потребує уваги",
    cls: "bg-red-600 text-white",
  },
};

const PAYMENT_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  unpaid: { label: "Не оплачено", cls: "bg-[#12100E]/8 text-[#24201C]/75" },
  partially_paid: { label: "Частково", cls: "bg-amber-900/10 text-amber-900" },
  paid: { label: "Оплачено", cls: "bg-emerald-900/12 text-emerald-900" },
  partially_refunded: {
    label: "Частк. повернення",
    cls: "bg-amber-900/15 text-amber-900",
  },
  refunded: { label: "Повернено", cls: "bg-red-900/10 text-red-800" },
};

const FULFILLMENT_LABELS: Record<string, string> = {
  unfulfilled: "Не відправлено",
  ready_to_ship: "Готово до відпр.",
  shipped: "Відправлено",
  delivered: "Доставлено",
  returned: "Повернення",
};

export function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: AdminOrderRow[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [creatingTest, setCreatingTest] = useState(false);

  async function handleCreateTestOrder() {
    setCreatingTest(true);
    try {
      const res = await fetch("/api/admin/orders/test", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.order?.id) {
        router.push(`/admin/orders/${data.order.id}`);
        return;
      }
      window.alert(data.error || "Не вдалося створити тестове замовлення");
    } finally {
      setCreatingTest(false);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialOrders.filter((o) => {
      if (statusFilter !== "all" && o.orderStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        (o.trackingNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [initialOrders, query, statusFilter]);

  const paidRevenueUah = useMemo(
    () =>
      initialOrders
        .filter((o) => o.paymentStatus === "paid")
        .reduce((sum, o) => sum + o.totalPayableUah, 0),
    [initialOrders]
  );

  const manualReviewCount = useMemo(
    () =>
      initialOrders.filter((o) => o.orderStatus === "needs_manual_review")
        .length,
    [initialOrders]
  );

  const newCount = useMemo(
    () => initialOrders.filter((o) => o.orderStatus === "new").length,
    [initialOrders]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
            Операції та продажі
          </p>
          <h1 className="mt-1 text-2xl font-medium">Замовлення та оплати</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={creatingTest}
            onClick={handleCreateTestOrder}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-4 py-2 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase transition hover:bg-[#24201C] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {creatingTest ? "Створення…" : "Тестове замовлення"}
            </span>
          </button>
          <Link
            href="/admin/inventory"
            className="rounded-full border border-[#12100E]/20 bg-[#FBF8F3] px-4 py-2 text-xs font-medium tracking-wider text-[#12100E] uppercase hover:bg-white"
          >
            Склад FEFO & Outbox →
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase">Усього замовлень</span>
            <ShoppingCart className="h-4 w-4 text-[#B58E58]" />
          </div>
          <p className="mt-2.5 text-3xl font-medium">{initialOrders.length}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">Нових: {newCount}</p>
        </div>

        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase">Оплачена виручка</span>
            <CreditCard className="h-4 w-4 text-[#B58E58]" />
          </div>
          <p className="mt-2.5 text-3xl font-medium">
            {paidRevenueUah.toLocaleString("uk-UA")} ₴
          </p>
          <p className="mt-1 text-xs text-[#24201C]/60">За підтвердженими оплатами</p>
        </div>

        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase">У дорозі / готові</span>
            <Truck className="h-4 w-4 text-[#B58E58]" />
          </div>
          <p className="mt-2.5 text-3xl font-medium">
            {
              initialOrders.filter(
                (o) =>
                  o.fulfillmentStatus === "ready_to_ship" ||
                  o.fulfillmentStatus === "shipped"
              ).length
            }
          </p>
          <p className="mt-1 text-xs text-[#24201C]/60">Доставка Нова Пошта</p>
        </div>

        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase">Ручна перевірка</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                manualReviewCount > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            />
          </div>
          <p className="mt-2.5 text-3xl font-medium">{manualReviewCount}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            {manualReviewCount > 0
              ? "Потребують рішення менеджера"
              : "Інцидентів немає"}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#24201C]/40" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Номер замовлення, клієнт, телефон або ТТН…"
            className="w-full rounded-xl border border-[#12100E]/15 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-[#B58E58]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "all", label: "Усі" },
            { key: "new", label: "Нові" },
            { key: "confirmed", label: "Підтверджені" },
            { key: "packing", label: "Пакування" },
            { key: "completed", label: "Виконані" },
            { key: "needs_manual_review", label: "Увага" },
            { key: "cancelled", label: "Скасовані" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === tab.key
                  ? "bg-[#12100E] text-[#FBF8F3]"
                  : "border border-[#12100E]/15 bg-white text-[#24201C] hover:border-[#B58E58]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="border-b border-[#12100E]/10 bg-[#12100E]/[0.03] text-[11px] font-semibold tracking-wider text-[#24201C]/60 uppercase">
              <tr>
                <th className="px-4 py-3">Замовлення</th>
                <th className="px-4 py-3">Клієнт</th>
                <th className="px-4 py-3">Склад</th>
                <th className="px-4 py-3">Сума</th>
                <th className="px-4 py-3">Оплата</th>
                <th className="px-4 py-3">Доставка / ТТН</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#12100E]/10">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-sm text-[#24201C]/60"
                  >
                    {initialOrders.length === 0
                      ? "Замовлень ще немає. Щойно клієнт оформить покупку на вітрині, вона з’явиться тут автоматично."
                      : "За вибраним фільтром замовлень не знайдено."}
                  </td>
                </tr>
              ) : (
                filtered.map((o) => {
                  const orderBadge = ORDER_STATUS_LABELS[o.orderStatus] ?? {
                    label: o.orderStatus,
                    cls: "bg-[#12100E]/10 text-[#12100E]",
                  };
                  const payBadge = PAYMENT_STATUS_LABELS[o.paymentStatus] ?? {
                    label: o.paymentStatus,
                    cls: "bg-[#12100E]/10 text-[#12100E]",
                  };

                  return (
                    <tr
                      key={o.id}
                      className="transition hover:bg-[#12100E]/[0.02]"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          className="font-mono text-xs font-semibold text-[#12100E] hover:text-[#B58E58]"
                        >
                          {o.orderNumber}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-[#24201C]/55">
                          {new Date(o.createdAt).toLocaleString("uk-UA")}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-[#12100E]">
                          {o.customerName}
                        </p>
                        <p className="text-[11px] text-[#24201C]/60">
                          {o.customerPhone || o.customerEmail}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="max-w-[200px] truncate text-[#12100E]">
                          {o.firstItemTitle}
                        </p>
                        <p className="text-[11px] text-[#24201C]/55">
                          Позицій: {o.itemsCount}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {o.totalPayableUah.toLocaleString("uk-UA")} ₴
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${payBadge.cls}`}
                        >
                          {payBadge.label}
                        </span>
                        <p className="mt-0.5 text-[10px] text-[#24201C]/55">
                          {o.paymentSummary}
                        </p>
                        {o.fiscalCode && (
                          <p className="mt-0.5 font-mono text-[10px] text-emerald-800">
                            Чек: {o.fiscalCode}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p>{FULFILLMENT_LABELS[o.fulfillmentStatus] ?? o.fulfillmentStatus}</p>
                        {o.trackingNumber && (
                          <p className="font-mono text-[10px] text-[#B58E58]">
                            ТТН: {o.trackingNumber}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-medium ${orderBadge.cls}`}
                        >
                          {orderBadge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#12100E]/15 bg-white px-3 py-1.5 text-xs font-medium text-[#12100E] hover:border-[#B58E58]"
                        >
                          Деталі
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
