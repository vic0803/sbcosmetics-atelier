"use client";

import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { Price } from "@/components/Price";

interface TrackedOrder {
  orderNumber: string;
  createdAt: string;
  orderStatus: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  subtotalUah?: number;
  promoDiscountUah?: number;
  certificateAppliedUah?: number;
  totalPayableUah: number;
  customerEmailMasked: string;
  delivery: {
    deliveryType: string;
    city: string;
    branch: string;
    trackingNumber: string | null;
  };
  items: Array<{
    title: string;
    variant: string;
    qty: number;
    totalUah: number;
  }>;
  isOwner: boolean;
  isClaimable: boolean;
}

const ORDER_STATUS_LABELS: Record<string, { uk: string; en: string }> = {
  new: { uk: "Оформлено", en: "Order Placed" },
  pending_payment: { uk: "Очікує оплати", en: "Awaiting Payment" },
  confirmed: { uk: "Підтверджено", en: "Confirmed" },
  processing: { uk: "Готується до відправки", en: "Preparing" },
  shipped: { uk: "В дорозі", en: "In Transit" },
  delivered: { uk: "Отримано", en: "Delivered" },
  completed: { uk: "Виконано", en: "Completed" },
  cancelled: { uk: "Скасовано", en: "Cancelled" },
  expired: { uk: "Термін оплати минув", en: "Payment Expired" },
  needs_manual_review: { uk: "На перевірці менеджера", en: "Under Review" },
};

const PAYMENT_STATUS_LABELS: Record<string, { uk: string; en: string }> = {
  paid: { uk: "Оплачено", en: "Paid" },
  unpaid: { uk: "Очікує оплати", en: "Unpaid" },
  pending: { uk: "Очікує оплати", en: "Pending" },
  refunded: { uk: "Повернено", en: "Refunded" },
  partially_refunded: { uk: "Часткове повернення", en: "Partially Refunded" },
  failed: { uk: "Помилка оплати", en: "Payment Failed" },
};

const DELIVERY_TYPE_LABELS: Record<string, { uk: string; en: string }> = {
  branch: { uk: "Відділення Нової Пошти", en: "Nova Poshta Branch" },
  locker: { uk: "Поштомат Нової Пошти", en: "Nova Poshta Locker" },
  courier: { uk: "Кур'єр Нової Пошти", en: "Nova Poshta Courier" },
};

function getProgressStepIndex(order: TrackedOrder): number | null {
  const os = order.orderStatus.toLowerCase();
  const fs = order.fulfillmentStatus.toLowerCase();

  if (["cancelled", "expired", "needs_manual_review"].includes(os)) {
    return null;
  }
  if (os === "delivered" || os === "completed" || fs === "delivered") {
    return 3;
  }
  if (os === "shipped" || fs === "shipped" || fs === "in_transit" || Boolean(order.delivery.trackingNumber)) {
    return 2;
  }
  if (
    os === "confirmed" ||
    os === "processing" ||
    fs === "ready_to_ship" ||
    fs === "packed" ||
    order.paymentStatus.toLowerCase() === "paid"
  ) {
    return 1;
  }
  return 0;
}

function OrderTrackingInner() {
  const params = useParams<{ orderNumber: string }>();
  const searchParams = useSearchParams();
  const token = searchParams.get("t");
  const { lang, user, openOverlay } = useStore();

  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [status, setStatus] = useState<
    "loading" | "ok" | "forbidden" | "not_found"
  >("loading");
  const [copiedField, setCopiedField] = useState<"order" | "ttn" | null>(null);

  useEffect(() => {
    if (!params?.orderNumber) return;
    const qs = token ? `?t=${encodeURIComponent(token)}` : "";
    fetch(`/api/orders/${encodeURIComponent(params.orderNumber)}${qs}`, {
      credentials: "include",
    })
      .then(async (res) => {
        if (res.status === 404) {
          setStatus("not_found");
          return;
        }
        if (res.status === 403 || !res.ok) {
          setStatus("forbidden");
          return;
        }
        const data = (await res.json()) as TrackedOrder;
        setOrder(data);
        setStatus("ok");
      })
      .catch(() => setStatus("forbidden"));
  }, [params?.orderNumber, token, user]);

  const handleCopy = async (text: string, field: "order" | "ttn") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const progressSteps = [
    { uk: "Оформлено", en: "Placed" },
    { uk: "Підтверджено", en: "Confirmed" },
    { uk: "В дорозі", en: "In Transit" },
    { uk: "Отримано", en: "Delivered" },
  ] as const;

  const activeStep = order ? getProgressStepIndex(order) : null;
  const orderStatusLabel = order
    ? ORDER_STATUS_LABELS[order.orderStatus.toLowerCase()]?.[lang] ??
      order.orderStatus
    : "";
  const paymentStatusLabel = order
    ? PAYMENT_STATUS_LABELS[order.paymentStatus.toLowerCase()]?.[lang] ??
      order.paymentStatus
    : "";
  const deliveryTypeLabel = order
    ? DELIVERY_TYPE_LABELS[order.delivery.deliveryType.toLowerCase()]?.[lang] ??
      ""
    : "";
  const totalItemsCount = order
    ? order.items.reduce((sum, item) => sum + item.qty, 0)
    : 0;
  const hasDiscounts = Boolean(
    order &&
      ((order.promoDiscountUah ?? 0) > 0 ||
        (order.certificateAppliedUah ?? 0) > 0)
  );

  return (
    <div
      data-header-theme="parchment"
      className="min-h-[80vh] bg-parchment pt-28 pb-24 lg:pt-36"
    >
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 text-(length:--sb-font-micro) font-medium tracking-[0.14em] text-muted uppercase transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>{lang === "uk" ? "До каталогу" : "Back to catalog"}</span>
        </Link>

        {status === "loading" && (
          <div className="mt-10 border-t border-parchment-line pt-8 sb-body text-muted">
            {lang === "uk"
              ? "Завантажуємо статус замовлення..."
              : "Loading order status..."}
          </div>
        )}

        {status === "not_found" && (
          <div className="mt-10 border-t border-parchment-line pt-8">
            <h1 className="font-display text-(length:--sb-font-section-title-compact) font-bold text-ink">
              {lang === "uk" ? "Замовлення не знайдено" : "Order not found"}
            </h1>
            <p className="mt-3 sb-body text-muted">
              {lang === "uk"
                ? "Перевірте номер замовлення або відкрийте посилання з листа підтвердження."
                : "Please check the order number or open the link from your confirmation email."}
            </p>
          </div>
        )}

        {status === "forbidden" && (
          <div className="mt-10 space-y-4 border-t border-parchment-line pt-8">
            <div className="inline-flex items-center gap-2 sb-label font-semibold tracking-[0.14em] text-accent uppercase">
              <Lock className="h-4 w-4" />
              <span>
                {lang === "uk" ? "Захищений доступ" : "Protected access"}
              </span>
            </div>
            <h1 className="font-display text-(length:--sb-font-section-title-compact) font-bold text-ink">
              {lang === "uk"
                ? "Увійдіть, щоб переглянути це замовлення"
                : "Sign in to view this order"}
            </h1>
            <p className="max-w-lg text-(length:--sb-font-body) leading-relaxed text-muted">
              {lang === "uk"
                ? "Відкрийте посилання з листа підтвердження або увійдіть у кабінет через email."
                : "Open the tracking link from your confirmation email or sign in to your account."}
            </p>
            <button
              type="button"
              onClick={() => openOverlay("account")}
              className="btn-tactile bg-ink px-6 py-3.5 sb-label font-semibold tracking-[0.14em] text-pearl uppercase hover:bg-ink-soft"
            >
              {lang === "uk" ? "Увійти в кабінет" : "Sign In"}
            </button>
          </div>
        )}

        {status === "ok" && order && (
          <div className="mt-8">
            {/* Header */}
            <div className="border-b border-parchment-line pb-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  className={`inline-flex items-center gap-2 sb-label font-semibold tracking-[0.16em] uppercase ${
                    activeStep === null ? "text-accent" : "text-sage"
                  }`}
                >
                  {activeStep === null ? (
                    <AlertCircle className="h-4 w-4" strokeWidth={1.9} />
                  ) : (
                    <Check className="h-4 w-4" strokeWidth={2.2} />
                  )}
                  <span>{orderStatusLabel}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(order.orderNumber, "order")}
                  title={
                    lang === "uk" ? "Скопіювати номер" : "Copy order number"
                  }
                  className="inline-flex items-center gap-2 border border-parchment-line px-3 py-1.5 font-mono sb-label font-medium tracking-[0.08em] text-ink tabular-nums transition-colors hover:border-ink"
                >
                  <span>{order.orderNumber}</span>
                  {copiedField === "order" ? (
                    <Check className="h-3.5 w-3.5 text-sage" strokeWidth={2} />
                  ) : (
                    <Copy
                      className="h-3.5 w-3.5 text-muted"
                      strokeWidth={1.7}
                    />
                  )}
                </button>
              </div>

              <h1 className="mt-5 font-display text-(length:--sb-font-section-title-compact) leading-[1.06] font-bold tracking-[-0.015em] text-ink">
                {lang === "uk" ? "Статус замовлення" : "Order Status"}
              </h1>

              <p className="mt-3 sb-body text-muted">
                {new Date(order.createdAt).toLocaleDateString(
                  lang === "uk" ? "uk-UA" : "en-US",
                  { day: "numeric", month: "long", year: "numeric" }
                )}
                {order.customerEmailMasked
                  ? ` · ${order.customerEmailMasked}`
                  : ""}
              </p>

              {/* 4-Step Progress Bar */}
              {activeStep !== null && (
                <ol className="mt-7 grid grid-cols-4 gap-2 sm:gap-3">
                  {progressSteps.map((step, idx) => {
                    const reached = idx <= activeStep;
                    const current = idx === activeStep;
                    return (
                      <li key={step.en} className="space-y-2">
                        <div
                          className={`h-[2px] w-full transition-colors ${
                            reached ? "bg-ink" : "bg-parchment-line"
                          }`}
                        />
                        <p
                          className={`text-(length:--sb-font-micro) tracking-[0.12em] uppercase ${
                            current
                              ? "font-semibold text-ink"
                              : reached
                                ? "font-medium text-ink-soft"
                                : "text-muted/70"
                          }`}
                        >
                          {step[lang]}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Section 1: Ordered items (each on its own line) */}
            <section className="mt-9">
              <div className="flex items-baseline justify-between gap-4 pb-3.5">
                <h2 className="text-(length:--sb-font-micro) font-semibold tracking-[0.16em] text-muted uppercase">
                  {lang === "uk" ? "Ваше замовлення" : "Your Order"}
                </h2>
                <span className="sb-label text-muted tabular-nums">
                  {totalItemsCount}{" "}
                  {lang === "uk"
                    ? "шт."
                    : totalItemsCount === 1
                      ? "item"
                      : "items"}
                </span>
              </div>

              <ul className="divide-y divide-parchment-line border-y border-parchment-line">
                {order.items.map((item, idx) => (
                  <li
                    key={`${item.title}-${idx}`}
                    className="flex items-baseline justify-between gap-4 py-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-(length:--sb-font-body) leading-snug font-medium text-ink">
                        {item.title}
                      </p>
                      <p className="mt-1 sb-label text-muted tabular-nums">
                        {item.variant ? `${item.variant} · ` : ""}× {item.qty}
                      </p>
                    </div>
                    <span className="shrink-0 sb-body font-semibold text-ink tabular-nums">
                      <Price value={item.totalUah} lang={lang} />
                    </span>
                  </li>
                ))}
              </ul>

              {/* Totals Breakdown */}
              <div className="space-y-2 border-b border-parchment-line py-5 sb-label">
                {hasDiscounts && typeof order.subtotalUah === "number" && (
                  <div className="flex items-center justify-between text-muted">
                    <span>{lang === "uk" ? "Товари" : "Subtotal"}</span>
                    <span className="tabular-nums">
                      <Price value={order.subtotalUah} lang={lang} />
                    </span>
                  </div>
                )}

                {(order.promoDiscountUah ?? 0) > 0 && (
                  <div className="flex items-center justify-between font-medium text-sage">
                    <span>{lang === "uk" ? "Знижка за промокодом" : "Promo discount"}</span>
                    <span className="tabular-nums">
                      <Price value={order.promoDiscountUah ?? 0} lang={lang} prefix="−" />
                    </span>
                  </div>
                )}

                {(order.certificateAppliedUah ?? 0) > 0 && (
                  <div className="flex items-center justify-between font-medium text-sage">
                    <span>{lang === "uk" ? "Подарунковий сертифікат" : "Gift certificate"}</span>
                    <span className="tabular-nums">
                      <Price value={order.certificateAppliedUah ?? 0} lang={lang} prefix="−" />
                    </span>
                  </div>
                )}

                <div className="flex items-baseline justify-between gap-4 pt-2">
                  <span className="sb-label font-semibold tracking-[0.14em] text-ink uppercase">
                    {lang === "uk" ? "Разом до сплати" : "Total"}
                  </span>
                  <span className="font-display text-(length:--sb-font-subsection-title) font-bold tracking-[-0.015em] text-ink tabular-nums">
                    <Price value={order.totalPayableUah} lang={lang} />
                  </span>
                </div>
              </div>
            </section>

            {/* Section 2: Delivery & Waybill (below order items) */}
            <section className="mt-9">
              <h2 className="pb-3.5 text-(length:--sb-font-micro) font-semibold tracking-[0.16em] text-muted uppercase">
                {lang === "uk" ? "Доставка та деталі" : "Delivery & Details"}
              </h2>

              <dl className="divide-y divide-parchment-line border-y border-parchment-line sb-body">
                <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
                  <dt className="shrink-0 sb-label font-medium tracking-[0.1em] text-muted uppercase">
                    {lang === "uk" ? "ТТН Нової Пошти" : "Nova Poshta Waybill"}
                  </dt>
                  <dd className="sm:text-right">
                    {order.delivery.trackingNumber ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(order.delivery.trackingNumber ?? "", "ttn")
                        }
                        className="inline-flex items-center gap-2 font-mono font-medium text-ink tabular-nums transition-colors hover:text-accent"
                      >
                        <span>{order.delivery.trackingNumber}</span>
                        {copiedField === "ttn" ? (
                          <Check
                            className="h-3.5 w-3.5 text-sage"
                            strokeWidth={2}
                          />
                        ) : (
                          <Copy
                            className="h-3.5 w-3.5 text-muted"
                            strokeWidth={1.7}
                          />
                        )}
                      </button>
                    ) : (
                      <span className="text-muted">
                        {lang === "uk"
                          ? "З'явиться після відправлення"
                          : "Assigned upon dispatch"}
                      </span>
                    )}
                  </dd>
                </div>

                <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
                  <dt className="shrink-0 sb-label font-medium tracking-[0.1em] text-muted uppercase">
                    {lang === "uk" ? "Доставка" : "Delivery"}
                  </dt>
                  <dd className="text-ink sm:text-right">
                    <span className="block">
                      {order.delivery.city}
                      {order.delivery.branch ? `, ${order.delivery.branch}` : ""}
                    </span>
                    {deliveryTypeLabel && (
                      <span className="mt-0.5 block sb-label text-muted">
                        {deliveryTypeLabel}
                      </span>
                    )}
                  </dd>
                </div>

                <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
                  <dt className="shrink-0 sb-label font-medium tracking-[0.1em] text-muted uppercase">
                    {lang === "uk" ? "Оплата" : "Payment"}
                  </dt>
                  <dd className="text-ink sm:text-right">
                    {paymentStatusLabel}
                  </dd>
                </div>
              </dl>
            </section>

            {!user && order.isClaimable && (
              <div className="mt-8 flex flex-col items-start justify-between gap-4 border-l-2 border-accent bg-accent-soft/50 px-5 py-4 sm:flex-row sm:items-center">
                <p className="text-(length:--sb-font-label) leading-relaxed text-ink-soft sm:text-(length:--sb-font-body)">
                  {lang === "uk"
                    ? "Увійдіть за кодом на пошту або через Google, щоб прив'язати це замовлення до кабінету."
                    : "Sign in with an email code or Google to link this order to your account."}
                </p>
                <button
                  type="button"
                  onClick={() => openOverlay("account")}
                  className="btn-tactile shrink-0 bg-ink px-5 py-2.5 text-(length:--sb-font-micro) font-semibold tracking-[0.14em] whitespace-nowrap text-pearl uppercase hover:bg-ink-soft"
                >
                  {lang === "uk" ? "Увійти" : "Sign In"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={null}>
      <OrderTrackingInner />
    </Suspense>
  );
}
