"use client";

import {
  ArrowLeft,
  Boxes,
  CreditCard,
  FileCheck2,
  Mail,
  MapPin,
  Radio,
  RotateCcw,
  Save,
  Truck,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

export interface AdminOrderDetailData {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  subtotalUah: number;
  promoDiscountUah: number;
  certificateAppliedUah: number;
  shippingUah: number;
  totalPayableUah: number;
  createdAt: string;
  paymentExpiresAt: string | null;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  delivery: {
    carrier: string;
    deliveryType: string;
    city: string;
    warehouse: string;
    streetAddress: string;
    recipientName: string;
    recipientPhone: string;
    comment: string;
  };
  items: Array<{
    id: string;
    productName: string;
    variantTitle: string;
    sku: string;
    unitPriceUah: number;
    quantity: number;
    totalUah: number;
    lots: Array<{ lotCode: string; quantity: number }>;
  }>;
  payments: Array<{
    id: string;
    type: string;
    provider: string;
    paymentMethod: string;
    externalPaymentId: string | null;
    status: string;
    amountUah: number;
    paidAt: string | null;
    createdAt: string;
  }>;
  shipments: Array<{
    id: string;
    carrier: string;
    trackingNumber: string | null;
    status: string;
    codAmountUah: number;
    labelPdfUrl: string | null;
  }>;
  fiscalReceipts: Array<{
    id: string;
    type: string;
    provider: string;
    fiscalCode: string | null;
    receiptUrl: string | null;
    amountUah: number;
    status: string;
    issuedAt: string | null;
  }>;
  returns: Array<{
    id: string;
    status: string;
    reason: string;
    refundUah: number;
    itemsCount: number;
    createdAt: string;
  }>;
  reservations: Array<{
    id: string;
    variantId: string;
    lotCode: string;
    quantity: number;
    status: string;
    expiresAt: string;
  }>;
  outboxEvents: Array<{
    id: string;
    eventType: string;
    status: string;
    attempts: number;
    lastError: string | null;
    createdAt: string;
  }>;
}

export function AdminOrderDetailClient({
  initialOrder,
}: {
  initialOrder: AdminOrderDetailData;
}) {
  const router = useRouter();
  const [orderStatus, setOrderStatus] = useState(initialOrder.orderStatus);
  const [paymentStatus, setPaymentStatus] = useState(initialOrder.paymentStatus);
  const [fulfillmentStatus, setFulfillmentStatus] = useState(
    initialOrder.fulfillmentStatus
  );
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [returnItemId, setReturnItemId] = useState(
    initialOrder.items[0]?.id ?? ""
  );
  const [returnQty, setReturnQty] = useState("1");
  const [returnCondition, setReturnCondition] = useState<
    "sealed_restock" | "opened_write_off"
  >("sealed_restock");
  const [returnReason, setReturnReason] = useState(
    "Повернення клієнтом (не підійшов засіб)"
  );
  const [resendEmail, setResendEmail] = useState(initialOrder.customer.email);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleResendReceiptCopy(receiptId: string) {
    setActionBusy(`resend-${receiptId}`);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/orders/${initialOrder.id}/fiscal`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiptId,
          email: resendEmail.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося надіслати копію");
      setNotice({
        type: "ok",
        text: `Копію чека повторно надіслано на ${data.sentTo}.`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка відправки копії",
      });
    } finally {
      setActionBusy(null);
    }
  }

  async function handleCreateTtn() {
    setActionBusy("ttn");
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/orders/${initialOrder.id}/shipment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weightKg: 0.5 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося створити ТТН");
      setNotice({
        type: "ok",
        text: `ТТН ${data.shipment.trackingNumber} створено (режим: ${data.mode}).`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка створення ТТН",
      });
    } finally {
      setActionBusy(null);
    }
  }

  async function handleIssueFiscal(
    type: "sale" | "return",
    returnId?: string
  ) {
    setActionBusy(`fiscal-${type}`);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/orders/${initialOrder.id}/fiscal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, returnId, paymentMethod: "card" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Помилка фіскалізації");
      setNotice({
        type: "ok",
        text: data.alreadyIssued
          ? `Чек продажу вже видано раніше (${data.receipt.fiscalCode}).`
          : `Фіскальний чек (${type}) видано: ${data.receipt.fiscalCode} (режим: ${data.mode}).`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка Checkbox",
      });
    } finally {
      setActionBusy(null);
    }
  }

  async function handleCreateReturn(e: FormEvent) {
    e.preventDefault();
    if (!returnItemId) return;
    setActionBusy("return");
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/orders/${initialOrder.id}/returns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: returnReason,
          items: [
            {
              orderItemId: returnItemId,
              quantity: Math.max(1, Number(returnQty) || 1),
              restockCondition: returnCondition,
            },
          ],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося оформити повернення");
      setNotice({
        type: "ok",
        text:
          returnCondition === "sealed_restock"
            ? "Повернення оформлено, товар повернуто на склад FEFO."
            : "Повернення оформлено, відкритий товар зафіксовано як списання.",
      });
      setShowReturnForm(false);
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка повернення",
      });
    } finally {
      setActionBusy(null);
    }
  }

  async function handleSaveStatuses() {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/orders/${initialOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderStatus,
          paymentStatus,
          fulfillmentStatus,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Не вдалося оновити статуси");
      }
      const resMsg = data.reservationAction
        ? ` (резерви складу: ${data.reservationAction})`
        : "";
      setNotice({
        type: "ok",
        text: `Статуси замовлення збережено${resMsg}.`,
      });
      setNote("");
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка оновлення",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#24201C]/70 hover:text-[#12100E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад до реєстру замовлень
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-medium">
              {initialOrder.orderNumber}
            </h1>
            <span className="text-xs text-[#24201C]/60">
              {new Date(initialOrder.createdAt).toLocaleString("uk-UA")}
            </span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wider text-[#24201C]/60">
            До сплати
          </p>
          <p className="text-2xl font-semibold">
            {initialOrder.totalPayableUah.toLocaleString("uk-UA")} ₴
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === "ok"
              ? "border-emerald-900/20 bg-emerald-50 text-emerald-900"
              : "border-red-900/20 bg-red-50 text-red-900"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Status Control Bar */}
      <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Статус замовлення
            </label>
            <select
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.target.value)}
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            >
              <option value="new">Нове (new)</option>
              <option value="confirmed">Підтверджено (confirmed)</option>
              <option value="packing">Пакування (packing)</option>
              <option value="completed">Виконано (completed)</option>
              <option value="needs_manual_review">
                Ручна перевірка (needs_manual_review)
              </option>
              <option value="cancelled">Скасовано (cancelled)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Статус оплати
            </label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            >
              <option value="unpaid">Не оплачено (unpaid)</option>
              <option value="partially_paid">Частково (partially_paid)</option>
              <option value="paid">Оплачено (paid)</option>
              <option value="partially_refunded">
                Частк. повернення (partially_refunded)
              </option>
              <option value="refunded">Повернено (refunded)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Статус доставки
            </label>
            <select
              value={fulfillmentStatus}
              onChange={(e) => setFulfillmentStatus(e.target.value)}
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            >
              <option value="unfulfilled">Не відправлено (unfulfilled)</option>
              <option value="ready_to_ship">
                Готово до відправки (ready_to_ship)
              </option>
              <option value="shipped">Відправлено (shipped)</option>
              <option value="delivered">Доставлено (delivered)</option>
              <option value="returned">Повернення (returned)</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveStatuses}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase transition hover:bg-[#24201C] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Збереження…" : "Оновити статуси"}</span>
            </button>
          </div>
        </div>
        <div className="mt-3">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Коментар для журналу аудиту (необов’язково)…"
            className="w-full rounded-xl border border-[#12100E]/10 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#B58E58]"
          />
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 cols */}
        <div className="space-y-6 lg:col-span-2">
          {/* Items */}
          <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
            <h2 className="text-base font-medium">Склад замовлення</h2>
            <div className="mt-4 divide-y divide-[#12100E]/10 text-sm">
              {initialOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="font-medium text-[#12100E]">
                      {item.productName}
                    </p>
                    <p className="text-xs text-[#24201C]/65">
                      {item.variantTitle} ·{" "}
                      <span className="font-mono">{item.sku}</span>
                    </p>
                    {item.lots.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#B58E58]">
                        Партії FEFO:{" "}
                        {item.lots
                          .map((l) => `${l.lotCode} (${l.quantity} шт.)`)
                          .join(", ")}
                      </p>
                    )}
                  </div>
                  <div className="text-right text-xs">
                    <p>
                      {item.quantity} × {item.unitPriceUah.toLocaleString("uk-UA")} ₴
                    </p>
                    <p className="mt-0.5 text-sm font-semibold">
                      {item.totalUah.toLocaleString("uk-UA")} ₴
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-[#12100E]/10 pt-4 text-xs">
              <div className="flex justify-between text-[#24201C]/70">
                <span>Товари</span>
                <span>{initialOrder.subtotalUah.toLocaleString("uk-UA")} ₴</span>
              </div>
              {initialOrder.promoDiscountUah > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Знижка за промокодом</span>
                  <span>
                    −{initialOrder.promoDiscountUah.toLocaleString("uk-UA")} ₴
                  </span>
                </div>
              )}
              {initialOrder.certificateAppliedUah > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Подарунковий сертифікат</span>
                  <span>
                    −{initialOrder.certificateAppliedUah.toLocaleString("uk-UA")} ₴
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#24201C]/70">
                <span>Доставка</span>
                <span>{initialOrder.shippingUah.toLocaleString("uk-UA")} ₴</span>
              </div>
              <div className="flex justify-between border-t border-[#12100E]/10 pt-2 text-sm font-semibold">
                <span>Разом до сплати</span>
                <span>
                  {initialOrder.totalPayableUah.toLocaleString("uk-UA")} ₴
                </span>
              </div>
            </div>
          </div>

          {/* Payments */}
          <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#B58E58]" />
              <h2 className="text-base font-medium">Транзакції та оплати</h2>
            </div>
            {initialOrder.payments.length === 0 ? (
              <p className="mt-3 text-xs text-[#24201C]/60">
                Платіжних транзакцій ще не зафіксовано.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#12100E]/10 text-xs">
                {initialOrder.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <div>
                      <p className="font-medium">
                        {p.provider.toUpperCase()} · {p.paymentMethod} ({p.type})
                      </p>
                      {p.externalPaymentId && (
                        <p className="font-mono text-[10px] text-[#24201C]/55">
                          ID: {p.externalPaymentId}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {p.amountUah.toLocaleString("uk-UA")} ₴ · {p.status}
                      </p>
                      <p className="text-[10px] text-[#24201C]/55">
                        {new Date(p.paidAt || p.createdAt).toLocaleString(
                          "uk-UA"
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Shipments & Fiscal Receipts */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-[#B58E58]" />
                  <h2 className="text-sm font-medium">Нова Пошта / ТТН</h2>
                </div>
                <button
                  type="button"
                  disabled={actionBusy === "ttn"}
                  onClick={handleCreateTtn}
                  className="rounded-full bg-[#12100E] px-3 py-1 text-[11px] font-medium text-[#FBF8F3] transition hover:bg-[#24201C] disabled:opacity-50"
                >
                  {actionBusy === "ttn" ? "Створення…" : "+ Створити ТТН"}
                </button>
              </div>
              {initialOrder.shipments.length === 0 ? (
                <p className="mt-3 text-xs text-[#24201C]/60">
                  ТТН ще не створено. Натисніть «Створити ТТН» — у тестовому
                  режимі згенерується макет накладної без витрат.
                </p>
              ) : (
                <div className="mt-3 space-y-2 text-xs">
                  {initialOrder.shipments.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[#12100E]/10 bg-white p-3"
                    >
                      <p className="font-mono font-semibold">
                        {s.trackingNumber || "Очікує номер ТТН"}
                      </p>
                      <p className="text-[#24201C]/65">
                        {s.carrier} · {s.status}
                        {s.codAmountUah > 0
                          ? ` · COD: ${s.codAmountUah} ₴`
                          : " · Передплата"}
                      </p>
                      {s.labelPdfUrl && (
                        <a
                          href={s.labelPdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-block font-medium text-[#B58E58] underline"
                        >
                          Друк маркування 100×100 ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[#B58E58]" />
                  <h2 className="text-sm font-medium">Каса (Checkbox ПРРО)</h2>
                </div>
                <button
                  type="button"
                  disabled={actionBusy === "fiscal-sale"}
                  onClick={() => handleIssueFiscal("sale")}
                  className="rounded-full bg-[#12100E] px-3 py-1 text-[11px] font-medium text-[#FBF8F3] transition hover:bg-[#24201C] disabled:opacity-50"
                >
                  {actionBusy === "fiscal-sale"
                    ? "Фіскалізація…"
                    : "+ Чек продажу"}
                </button>
              </div>
              {initialOrder.fiscalReceipts.length === 0 ? (
                <p className="mt-3 text-xs text-[#24201C]/60">
                  Фіскальних чеків ще немає. У mock/sandbox-режимі чек не
                  відправляється в ДПС.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
                      placeholder="Email клієнта для копії чека…"
                      className="flex-1 rounded-lg border border-[#12100E]/15 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-[#B58E58]"
                    />
                  </div>
                  {initialOrder.fiscalReceipts.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[#12100E]/10 bg-white p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-medium">
                            {r.type === "return" ? "Повернення" : "Продаж"} ·{" "}
                            {r.amountUah} ₴ ({r.status})
                          </p>
                          {r.fiscalCode && (
                            <p className="font-mono text-[10px] text-[#24201C]/60">
                              ФН: {r.fiscalCode}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={actionBusy === `resend-${r.id}`}
                          onClick={() => handleResendReceiptCopy(r.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#12100E]/20 bg-[#FBF8F3] px-2.5 py-1 text-[10px] font-medium text-[#12100E] transition hover:border-[#B58E58] disabled:opacity-50"
                        >
                          <Mail className="h-3 w-3 text-[#B58E58]" />
                          <span>
                            {actionBusy === `resend-${r.id}`
                              ? "Надсилання…"
                              : "Надіслати копію"}
                          </span>
                        </button>
                      </div>
                      {r.receiptUrl && (
                        <a
                          href={r.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-block font-medium text-[#B58E58] underline"
                        >
                          Відкрити чек ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Returns Block */}
          <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-[#B58E58]" />
                <h2 className="text-base font-medium">Повернення (Returns)</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowReturnForm((v) => !v)}
                className="rounded-full border border-[#12100E]/20 bg-white px-3.5 py-1.5 text-xs font-medium hover:border-[#B58E58]"
              >
                {showReturnForm ? "Закрити форму" : "+ Оформити повернення"}
              </button>
            </div>

            {showReturnForm && (
              <form
                onSubmit={handleCreateReturn}
                className="mt-4 space-y-3 rounded-xl border border-[#B58E58]/35 bg-white p-4 text-xs"
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-medium">Позиція</label>
                    <select
                      value={returnItemId}
                      onChange={(e) => setReturnItemId(e.target.value)}
                      className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5"
                    >
                      {initialOrder.items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.productName} ({item.variantTitle}) — макс.{" "}
                          {item.quantity} шт.
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Кількість</label>
                    <input
                      type="number"
                      min={1}
                      value={returnQty}
                      onChange={(e) => setReturnQty(e.target.value)}
                      className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium">
                      Стан товару (FEFO)
                    </label>
                    <select
                      value={returnCondition}
                      onChange={(e) =>
                        setReturnCondition(
                          e.target.value as
                            | "sealed_restock"
                            | "opened_write_off"
                        )
                      }
                      className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5"
                    >
                      <option value="sealed_restock">
                        Запечатано — повернути на склад (restock)
                      </option>
                      <option value="opened_write_off">
                        Відкрито / пошкоджено — списати (write-off)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Причина</label>
                    <input
                      required
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={actionBusy === "return"}
                    className="rounded-full bg-[#12100E] px-4 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                  >
                    {actionBusy === "return"
                      ? "Оформлення…"
                      : "Підтвердити повернення"}
                  </button>
                </div>
              </form>
            )}

            {initialOrder.returns.length === 0 ? (
              <p className="mt-3 text-xs text-[#24201C]/60">
                Повернень по цьому замовленню немає.
              </p>
            ) : (
              <div className="mt-3 space-y-2 text-xs">
                {initialOrder.returns.map((ret) => (
                  <div
                    key={ret.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#12100E]/10 bg-white p-3"
                  >
                    <div>
                      <p className="font-medium text-[#12100E]">
                        Повернення {ret.itemsCount} шт. · {ret.refundUah} ₴ (
                        {ret.status})
                      </p>
                      <p className="text-[#24201C]/65">{ret.reason}</p>
                    </div>
                    <button
                      type="button"
                      disabled={actionBusy === "fiscal-return"}
                      onClick={() => handleIssueFiscal("return", ret.id)}
                      className="rounded-full border border-[#12100E]/20 px-3 py-1 text-[11px] font-medium hover:border-[#B58E58]"
                    >
                      + Чек повернення Checkbox
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Outbox Events for this Order */}
          <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-[#B58E58]" />
              <h2 className="text-base font-medium">
                Події Outbox по замовленню
              </h2>
            </div>
            {initialOrder.outboxEvents.length === 0 ? (
              <p className="mt-3 text-xs text-[#24201C]/60">Подій немає.</p>
            ) : (
              <div className="mt-3 divide-y divide-[#12100E]/10 text-xs">
                {initialOrder.outboxEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <div>
                      <span className="font-mono font-medium">
                        {ev.eventType}
                      </span>
                      {ev.lastError && (
                        <p className="mt-0.5 text-[11px] text-red-700">
                          {ev.lastError}
                        </p>
                      )}
                    </div>
                    <span className="rounded-full bg-[#12100E]/8 px-2.5 py-0.5 font-medium">
                      {ev.status} (спроб: {ev.attempts})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 col */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#B58E58]" />
              <h2 className="text-sm font-medium">Покупець</h2>
            </div>
            <div className="mt-3 space-y-1 text-xs text-[#24201C]/80">
              <p className="text-sm font-medium text-[#12100E]">
                {initialOrder.customer.name}
              </p>
              {initialOrder.customer.phone && (
                <p>{initialOrder.customer.phone}</p>
              )}
              {initialOrder.customer.email && (
                <p>{initialOrder.customer.email}</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#B58E58]" />
              <h2 className="text-sm font-medium">Доставка та отримувач</h2>
            </div>
            <div className="mt-3 space-y-1.5 text-xs text-[#24201C]/80">
              <p className="font-medium text-[#12100E]">
                {initialOrder.delivery.recipientName ||
                  initialOrder.customer.name}
              </p>
              {initialOrder.delivery.recipientPhone && (
                <p>{initialOrder.delivery.recipientPhone}</p>
              )}
              <p>
                {initialOrder.delivery.carrier} ·{" "}
                {initialOrder.delivery.deliveryType}
              </p>
              <p>{initialOrder.delivery.city}</p>
              {initialOrder.delivery.warehouse && (
                <p>{initialOrder.delivery.warehouse}</p>
              )}
              {initialOrder.delivery.streetAddress && (
                <p>{initialOrder.delivery.streetAddress}</p>
              )}
              {initialOrder.delivery.comment && (
                <p className="mt-2 rounded-lg bg-white p-2 italic text-[#24201C]/70">
                  «{initialOrder.delivery.comment}»
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
            <div className="flex items-center gap-2">
              <Boxes className="h-4 w-4 text-[#B58E58]" />
              <h2 className="text-sm font-medium">Резерви FEFO</h2>
            </div>
            {initialOrder.reservations.length === 0 ? (
              <p className="mt-3 text-xs text-[#24201C]/60">
                Активних резервів немає.
              </p>
            ) : (
              <div className="mt-3 space-y-2 text-xs">
                {initialOrder.reservations.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-lg bg-white px-3 py-2"
                  >
                    <div>
                      <p className="font-mono text-[11px]">{r.lotCode}</p>
                      <p className="text-[10px] text-[#24201C]/55">
                        {r.quantity} шт.
                      </p>
                    </div>
                    <span className="rounded bg-[#12100E]/8 px-2 py-0.5 text-[10px] font-medium">
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
