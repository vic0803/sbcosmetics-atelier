"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Lock,
  Map as MapIcon,
  Minus,
  Plus,
  Truck,
  UserCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatWarehouseSchedule,
  NovaPoshtaMapModal,
  type MapWarehouseItem,
} from "@/components/delivery/NovaPoshtaMapModal";
import {
  NovaPoshtaSelect,
  type NovaPoshtaSelectOption,
} from "@/components/delivery/NovaPoshtaSelect";
import { PhoneCountryInput } from "@/components/ui/PhoneCountryInput";
import { FormField } from "@/components/forms/FormField";
import { Button, ButtonLink } from "@/components/ui";
import { useStore, type OrderRecord } from "@/context/StoreContext";
import { BUNDLES } from "@/data/bundles";
import {
  formatCourierAddress,
  splitCourierAddress,
} from "@/lib/courier-address";
import { formatPrice } from "@/lib/format";
import { Price } from "./Price";
import { normalizeUaPhoneE164 } from "@/lib/phone";
import {
  checkoutFormSchema,
  extractFieldErrors,
  resolveValidationMessage,
  type ValidationErrorCode,
} from "@/lib/validation";
import { imageSrcSet } from "@/lib/responsive-image";

const POPULAR_CITIES = [
  "Львів",
  "Київ",
  "Одеса",
  "Дніпро",
  "Харків",
  "Івано-Франківськ",
];

interface PlacedOrderItem {
  key: string;
  title: string;
  variant?: string;
  qty: number;
  totalUah: number;
  image?: string;
  href?: string;
}

type PlacedOrderState = Omit<OrderRecord, "items"> & {
  trackingUrl?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  recipientName?: string;
  paymentMethod?: "apple-monobank" | "card" | "cod";
  subtotal?: number;
  discountAmount?: number;
  promoCode?: string | null;
  freeShipping?: boolean;
  items?: PlacedOrderItem[];
};

export function CheckoutClient() {
  const router = useRouter();
  const {
    hydrated,
    lang,
    t,
    resolveProduct,
    user,
    addresses,
    openOverlay,
    syncAccountFromServer,
    cartItems,
    cartSubtotal,
    promoCode,
    discountAmount,
    cartTotal,
    freeShippingThreshold,
    applyPromo,
    clearPromo,
    clearCart,
  } = useStore();

  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ? normalizeUaPhoneE164(user.phone) : "");
  const [saveAsDefaultAddress, setSaveAsDefaultAddress] = useState(true);
  const [deliveryType, setDeliveryType] = useState<
    "branch" | "locker" | "courier"
  >(user?.deliveryType ?? "branch");
  const [city, setCity] = useState(user?.city || "Львів");
  const [cityRef, setCityRef] = useState<string | null>(
    "db5c88f5-391c-11dd-90d9-001a92567626"
  );
  const [branch, setBranch] = useState("");
  const [branchRef, setBranchRef] = useState<string | null>(null);
  const [branchSchedule, setBranchSchedule] =
    useState<MapWarehouseItem["schedule"]>(null);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [streetName, setStreetName] = useState("");
  const [streetRef, setStreetRef] = useState<string | null>(null);
  const [buildingNumber, setBuildingNumber] = useState("");
  const [flat, setFlat] = useState("");
  const [deliveryErrors, setDeliveryErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    city?: string;
    branch?: string;
    street?: string;
    building?: string;
    flat?: string;
  }>({});
  const [paymentMethod, setPaymentMethod] = useState<
    "apple-monobank" | "card" | "cod"
  >("apple-monobank");
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderState | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  const draftHydratedRef = useRef(false);
  const popularCityAbortRef = useRef<AbortController | null>(null);

  // Restore draft checkout fields after OAuth redirect or page reload (Slice 1 acceptance)
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("sb_checkout_draft");
      if (!raw) return;
      const draft = JSON.parse(raw) as Partial<{
        firstName: string;
        lastName: string;
        email: string;
        phone: string;
        deliveryType: "branch" | "locker" | "courier";
        city: string;
        cityRef: string | null;
        branch: string;
        branchRef: string | null;
        streetName: string;
        streetRef: string | null;
        buildingNumber: string;
        flat: string;
        paymentMethod: "apple-monobank" | "card" | "cod";
      }>;
      // Restoring browser-only sessionStorage after hydration is a legitimate effect: reading it
      // during render would make the SSR markup differ from the first client render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (draft.firstName) setFirstName(draft.firstName);
      if (draft.lastName) setLastName(draft.lastName);
      if (draft.email) setEmail(draft.email);
      if (draft.phone) setPhone(draft.phone);
      const draftType = draft.deliveryType ?? "branch";
      const draftBranch = draft.branch ?? "";
      const isMismatchedDraft =
        (draftType === "branch" && /поштомат/i.test(draftBranch)) ||
        (draftType === "locker" && /відділення/i.test(draftBranch));
      if (draft.deliveryType) setDeliveryType(draft.deliveryType);
      if (draft.city) setCity(draft.city);
      if (draft.cityRef !== undefined) setCityRef(draft.cityRef);
      if (draftBranch && !isMismatchedDraft) {
        setBranch(draftBranch);
        if (draft.branchRef !== undefined) setBranchRef(draft.branchRef);
      } else if (isMismatchedDraft) {
        setBranch("");
        setBranchRef(null);
      }
      if (draft.streetName) setStreetName(draft.streetName);
      if (draft.streetRef !== undefined) setStreetRef(draft.streetRef);
      if (draft.buildingNumber) setBuildingNumber(draft.buildingNumber);
      if (draft.flat) setFlat(draft.flat);
      if (draft.paymentMethod) setPaymentMethod(draft.paymentMethod);
    } catch {
      // ignore storage errors
    } finally {
      draftHydratedRef.current = true;
    }
  }, []);

  // Hydrate default saved address when user logs in and no valid draft overrides it
  useEffect(() => {
    if (!addresses.length) return;
    try {
      const raw = window.sessionStorage.getItem("sb_checkout_draft");
      if (raw) {
        const draft = JSON.parse(raw) as {
          deliveryType?: "branch" | "locker" | "courier";
          branch?: string;
          branchRef?: string | null;
          streetName?: string;
          streetRef?: string | null;
        };
        const hasValidBranchDraft =
          draft.deliveryType !== "courier" &&
          Boolean(draft.branch && draft.branchRef);
        const hasValidCourierDraft =
          draft.deliveryType === "courier" &&
          Boolean(draft.streetName && draft.streetRef);
        if (hasValidBranchDraft || hasValidCourierDraft) return;
      }
    } catch {
      // ignore
    }
    const def = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (!def) return;
    // Depends on the sessionStorage draft check above (browser-only), so it stays an effect
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDeliveryType(def.deliveryType);
    if (def.cityName) setCity(def.cityName);
    setCityRef(def.cityRef ?? null);
    if (def.deliveryType === "courier") {
      const split = splitCourierAddress(def.streetAddress ?? "");
      setStreetName(split.street);
      setStreetRef(def.warehouseRef ?? null);
      setBuildingNumber(split.building);
      setFlat(split.flat);
      setBranch(def.streetAddress ?? "");
      setBranchRef(null);
    } else {
      const wh = def.warehouseName ?? "";
      const mismatched =
        (def.deliveryType === "branch" && /поштомат/i.test(wh)) ||
        (def.deliveryType === "locker" && /відділення/i.test(wh));
      setBranch(mismatched ? "" : wh);
      setBranchRef(mismatched ? null : (def.warehouseRef ?? null));
    }
  }, [addresses]);

  // Persist entered checkout fields so signing in never clears typed input
  useEffect(() => {
    if (!draftHydratedRef.current) return;
    try {
      window.sessionStorage.setItem(
        "sb_checkout_draft",
        JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          deliveryType,
          city,
          cityRef,
          branch,
          branchRef,
          streetName,
          streetRef,
          buildingNumber,
          flat,
          paymentMethod,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    firstName,
    lastName,
    email,
    phone,
    deliveryType,
    city,
    cityRef,
    branch,
    branchRef,
    streetName,
    streetRef,
    buildingNumber,
    flat,
    paymentMethod,
  ]);

  const fetchCityOptions = useCallback(
    async (
      query: string,
      signal: AbortSignal
    ): Promise<NovaPoshtaSelectOption<{ ref: string; name: string; area: string }>[]> => {
      const res = await fetch(
        `/api/delivery/nova-poshta/cities?q=${encodeURIComponent(query)}`,
        { signal }
      );
      if (!res.ok) return [];
      const data = (await res.json()) as {
        cities?: Array<{ ref: string; name: string; area: string }>;
      };
      return (data.cities ?? []).map((c) => ({
        key: c.ref,
        label: c.name,
        sublabel: c.area || undefined,
        data: c,
      }));
    },
    []
  );

  const fetchWarehouseOptions = useCallback(
    async (
      query: string,
      signal: AbortSignal
    ): Promise<NovaPoshtaSelectOption<MapWarehouseItem>[]> => {
      const params = new URLSearchParams({
        type: deliveryType === "locker" ? "locker" : "branch",
        limit: "40",
        ...(cityRef ? { cityRef } : {}),
        ...(city.trim() ? { cityName: city.trim() } : {}),
        ...(query ? { q: query } : {}),
      });
      const res = await fetch(
        `/api/delivery/nova-poshta/warehouses?${params.toString()}`,
        { signal }
      );
      if (!res.ok) return [];
      const data = (await res.json()) as { warehouses?: MapWarehouseItem[] };
      return (data.warehouses ?? []).map((w) => {
        const sched = formatWarehouseSchedule(w.schedule, lang);
        return {
          key: w.ref,
          label: w.description,
          sublabel:
            sched.length > 0
              ? sched.map((s) => `${s.label}: ${s.hours}`).join(" · ")
              : undefined,
          data: w,
        };
      });
    },
    [city, cityRef, deliveryType, lang]
  );

  const fetchStreetOptions = useCallback(
    async (
      query: string,
      signal: AbortSignal
    ): Promise<
      NovaPoshtaSelectOption<{
        ref: string;
        name: string;
        streetsType: string;
        fullName: string;
      }>[]
    > => {
      const params = new URLSearchParams({
        q: query,
        ...(cityRef ? { cityRef } : {}),
        ...(city.trim() ? { cityName: city.trim() } : {}),
      });
      const res = await fetch(
        `/api/delivery/nova-poshta/streets?${params.toString()}`,
        { signal }
      );
      if (!res.ok) return [];
      const data = (await res.json()) as {
        streets?: Array<{
          ref: string;
          name: string;
          streetsType: string;
          fullName: string;
        }>;
      };
      return (data.streets ?? []).map((s) => ({
        key: s.ref,
        label: s.fullName,
        data: s,
      }));
    },
    [city, cityRef]
  );

  // Prefill only empty recipient contact fields when the signed-in profile arrives or changes
  // (adjusted during render; a restored draft still wins because it only fills its own fields)
  const [prefilledFrom, setPrefilledFrom] = useState<typeof user | undefined>(undefined);
  if (user !== prefilledFrom) {
    setPrefilledFrom(user);
    if (user) {
      const parts = user.name.trim().split(/\s+/).filter(Boolean);
      setFirstName((prev) => prev || user.firstName || parts[0] || "");
      setLastName((prev) => prev || user.lastName || (parts.length > 1 ? parts.slice(1).join(" ") : ""));
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || (user.phone ? normalizeUaPhoneE164(user.phone) : ""));
    }
  }

  // Redirect to catalog if user lands on /checkout with an empty cart
  useEffect(() => {
    if (hydrated && cartItems.length === 0 && !placedOrder) {
      router.replace("/catalog");
    }
  }, [hydrated, cartItems.length, placedOrder, router]);

  const freeShipping = cartTotal >= freeShippingThreshold;
  const remaining = Math.max(0, freeShippingThreshold - cartTotal);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    if (applyPromo(promoInput)) {
      setPromoInput("");
      setPromoError(false);
      setPromoOpen(false);
    } else {
      setPromoError(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0 || submitting) return;

    setSubmitError("");
    const parsed = checkoutFormSchema.safeParse({
      firstName,
      lastName,
      email,
      phone,
      deliveryType,
      city,
      cityRef,
      branch,
      branchRef,
      streetName,
      streetRef,
      buildingNumber,
      flat,
    });

    if (!parsed.success) {
      const nextErrors = extractFieldErrors<
        | "firstName"
        | "lastName"
        | "email"
        | "phone"
        | "city"
        | "branch"
        | "street"
        | "building"
        | "flat"
      >(parsed.error);
      setDeliveryErrors(nextErrors);
      const firstIdMap: Array<[keyof typeof nextErrors, string]> = [
        ["firstName", "chk-first-name"],
        ["lastName", "chk-last-name"],
        ["email", "chk-email"],
        ["phone", "chk-phone"],
        ["city", "chk-city"],
        ["branch", "chk-branch"],
        ["street", "chk-street"],
        ["building", "chk-building"],
        ["flat", "chk-flat"],
      ];
      const firstMatch = firstIdMap.find(([key]) => Boolean(nextErrors[key]));
      if (firstMatch) {
        const el = document.getElementById(firstMatch[1]);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el instanceof HTMLInputElement || el instanceof HTMLButtonElement) {
          el.focus({ preventScroll: true });
        }
      }
      return;
    }

    const effectiveCity = city.trim();
    const effectiveBranch =
      deliveryType === "courier"
        ? formatCourierAddress(streetName, buildingNumber, flat)
        : branch.trim();

    setDeliveryErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          idempotencyKey,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: normalizeUaPhoneE164(phone),
          deliveryType,
          city: effectiveCity,
          cityRef,
          branch: effectiveBranch,
          branchRef: deliveryType === "courier" ? null : branchRef,
          streetRef: deliveryType === "courier" ? streetRef : null,
          buildingNumber: deliveryType === "courier" ? buildingNumber.trim() : null,
          flat: deliveryType === "courier" ? flat.trim() || null : null,
          saveAsDefaultAddress: user ? saveAsDefaultAddress : undefined,
          paymentMethod,
          promoCode: promoCode ?? undefined,
          items: cartItems.map((i) => ({
            kind: i.kind,
            id: i.id,
            variantIndex: i.variantIndex,
            qty: i.qty,
          })),
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        fieldErrors?: Partial<Record<string, ValidationErrorCode>>;
        orderNumber?: string;
        totalUah?: number;
        trackingNumber?: string;
        trackingUrl?: string;
        itemsSummary?: string;
      };

      if (!res.ok) {
        if (payload.fieldErrors && Object.keys(payload.fieldErrors).length > 0) {
          setDeliveryErrors(payload.fieldErrors);
        }
        if (payload.error === "OUT_OF_STOCK") {
          setSubmitError(
            lang === "uk"
              ? "На жаль, одного з обраних засобів уже немає у потрібній кількості на складі."
              : "Unfortunately, one of the selected items is out of stock."
          );
        } else if (payload.error === "INVALID_DELIVERY" && payload.message) {
          setSubmitError(payload.message);
        } else {
          setSubmitError(
            lang === "uk"
              ? "Не вдалося оформити замовлення. Перевірте заповнені поля та спробуйте ще раз."
              : "Could not place order. Please check your details and try again."
          );
        }
        return;
      }

      const placedItems: PlacedOrderItem[] = [];
      for (const item of cartItems) {
        if (item.kind === "bundle") {
          const b = BUNDLES.find((x) => x.id === item.id);
          if (!b) continue;
          placedItems.push({
            key: `placed-b-${b.id}`,
            title: b.name[lang],
            variant: b.badge[lang],
            qty: item.qty,
            totalUah: b.bundlePrice * item.qty,
            image: b.image,
          });
        } else {
          const p = resolveProduct(item.id);
          if (!p) continue;
          const v = p.variants[item.variantIndex] ?? p.variants[0];
          placedItems.push({
            key: `placed-p-${p.id}-${item.variantIndex}`,
            title: p.name[lang],
            variant: v?.label[lang],
            qty: item.qty,
            totalUah: (v ? v.price : p.price) * item.qty,
            image: p.image,
            href: `/product/${p.id}`,
          });
        }
      }

      const recipientFullName = [firstName.trim(), lastName.trim()]
        .filter(Boolean)
        .join(" ");

      const created: PlacedOrderState = {
        id: payload.orderNumber ?? "SB-2026-00000",
        date: new Date().toLocaleDateString(lang === "uk" ? "uk-UA" : "en-US"),
        status: "processing",
        trackingNumber: payload.trackingNumber ?? "",
        city: effectiveCity,
        branch: effectiveBranch,
        deliveryType,
        total: payload.totalUah ?? cartTotal,
        itemsSummary: payload.itemsSummary ?? "",
        trackingUrl: payload.trackingUrl,
        buyerEmail: email.trim(),
        buyerPhone: phone.trim(),
        recipientName: recipientFullName,
        paymentMethod,
        subtotal: cartSubtotal,
        discountAmount,
        promoCode,
        freeShipping,
        items: placedItems,
      };

      try {
        window.sessionStorage.removeItem("sb_checkout_draft");
      } catch {
        // ignore
      }

      clearCart();
      setPlacedOrder(created);
      if (user) {
        void syncAccountFromServer();
      }
    } catch {
      setSubmitError(
        lang === "uk"
          ? "Помилка з'єднання із сервером. Оновіть сторінку та спробуйте ще раз."
          : "Connection error. Please refresh the page and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full min-h-[52px] rounded-none border-0 border-b border-[var(--sb-border-control)] bg-transparent px-0 py-3 sb-body text-ink placeholder:text-[var(--sb-text-placeholder)] transition-colors hover:border-ink focus:border-[var(--sb-focus-ring)] focus:outline-none";
  const labelClass =
    "mb-1.5 block sb-label font-semibold tracking-[0.09em] text-[var(--sb-text-secondary)] uppercase";

  if (placedOrder) {
    const paymentLabelMap = {
      "apple-monobank": "Apple Pay / Google Pay / Monobank",
      card:
        lang === "uk"
          ? "Банківська картка Visa / Mastercard"
          : "Visa / Mastercard",
      cod:
        lang === "uk"
          ? "Оплата при отриманні (Нова Пошта)"
          : "Pay on Pickup (Nova Poshta)",
    } as const;

    const deliveryTypeLabelMap = {
      branch: lang === "uk" ? "Відділення Нової Пошти" : "Nova Poshta Branch",
      locker: lang === "uk" ? "Поштомат Нової Пошти" : "Nova Poshta Locker",
      courier: lang === "uk" ? "Кур'єр Нової Пошти" : "Nova Poshta Courier",
    } as const;

    const fallbackItems =
      (!placedOrder.items || placedOrder.items.length === 0) &&
      placedOrder.itemsSummary
        ? placedOrder.itemsSummary
            .split(/,\s+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const totalItemsCount =
      placedOrder.items && placedOrder.items.length > 0
        ? placedOrder.items.reduce((sum, item) => sum + item.qty, 0)
        : fallbackItems.length;

    const handleCopyOrderId = async () => {
      try {
        await navigator.clipboard.writeText(placedOrder.id);
        setCopiedOrderId(true);
        window.setTimeout(() => setCopiedOrderId(false), 2000);
      } catch {
        // ignore clipboard errors
      }
    };

    return (
      <div
        data-header-theme="parchment"
        className="min-h-[80vh] bg-parchment sb-page-top-breadcrumb pb-24"
      >
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          {/* Header: Status left + Order number copyable right */}
          <div className="border-b border-parchment-line pb-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 sb-label font-semibold tracking-[0.18em] text-sage uppercase">
                <Check className="h-4 w-4" strokeWidth={2.2} />
                <span>
                  {lang === "uk" ? "Замовлення оформлено" : "Order Confirmed"}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyOrderId}
                title={lang === "uk" ? "Скопіювати номер" : "Copy order number"}
                className="inline-flex items-center gap-2 border border-parchment-line px-3 py-1.5 font-mono sb-label font-medium tracking-[0.08em] text-ink tabular-nums transition-colors hover:border-ink"
              >
                <span>{placedOrder.id}</span>
                {copiedOrderId ? (
                  <Check className="h-3.5 w-3.5 text-sage" strokeWidth={2} />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-muted" strokeWidth={1.7} />
                )}
              </button>
            </div>

            <h1 className="mt-5 font-display text-3xl leading-[1.06] font-bold tracking-[-0.015em] text-ink sm:text-5xl">
              {t("checkout.successTitle")}
            </h1>

            <p className="mt-4 max-w-2xl text-(length:--sb-font-body) leading-relaxed text-ink-soft sm:text-(length:--sb-font-lead)">
              {t("checkout.successDesc")}
            </p>

            {/* Separate temporary gateway note — easy to remove once Monobank / NP live */}
            <p className="mt-3.5 max-w-2xl border-l-2 border-parchment-line pl-4 text-(length:--sb-font-label) leading-relaxed text-muted sm:text-(length:--sb-font-body)">
              {t("checkout.successGatewayNote")}
            </p>
          </div>

          {/* Section 1: Ordered items (each item on its own line) */}
          <section className="mt-9">
            <div className="flex items-baseline justify-between gap-4 pb-3.5">
              <h2 className="sb-meta font-semibold tracking-[0.15em] text-muted uppercase">
                {lang === "uk" ? "Ваше замовлення" : "Your Order"}
              </h2>
              {totalItemsCount > 0 && (
                <span className="sb-label text-muted tabular-nums">
                  {totalItemsCount}{" "}
                  {lang === "uk" ? "шт." : totalItemsCount === 1 ? "item" : "items"}
                </span>
              )}
            </div>

            {placedOrder.items && placedOrder.items.length > 0 ? (
              <ul className="divide-y divide-parchment-line border-y border-parchment-line">
                {placedOrder.items.map((item) => (
                  <li
                    key={item.key}
                    className="flex items-center gap-4 py-4"
                  >
                    {item.image && (
                      <div className="h-[58px] w-[46px] shrink-0 overflow-hidden rounded-none bg-surface-soft">
                        <img
                          src={item.image}
                          srcSet={imageSrcSet(item.image)}
                          sizes="96px"
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      {item.href ? (
                        <Link
                          href={item.href}
                          className="block text-(length:--sb-font-body) leading-snug font-medium text-ink transition-colors hover:text-accent"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        <p className="text-(length:--sb-font-body) leading-snug font-medium text-ink">
                          {item.title}
                        </p>
                      )}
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
            ) : (
              fallbackItems.length > 0 && (
                <ul className="divide-y divide-parchment-line border-y border-parchment-line">
                  {fallbackItems.map((line, idx) => (
                    <li
                      key={`${line}-${idx}`}
                      className="py-3.5 text-(length:--sb-font-body) leading-snug text-ink"
                    >
                      {line}
                    </li>
                  ))}
                </ul>
              )
            )}

            {/* Totals Breakdown */}
            <div className="space-y-2 border-b border-parchment-line py-5 sb-label">
              {typeof placedOrder.subtotal === "number" &&
                typeof placedOrder.discountAmount === "number" &&
                placedOrder.discountAmount > 0 && (
                  <>
                    <div className="flex items-center justify-between text-muted">
                      <span>{t("cart.subtotal")}</span>
                      <span className="tabular-nums">
                        <Price value={placedOrder.subtotal} lang={lang} />
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-medium text-sage">
                      <span>
                        {t("cart.discount")}
                        {placedOrder.promoCode ? ` (${placedOrder.promoCode})` : ""}
                      </span>
                      <span className="tabular-nums">
                        <Price value={placedOrder.discountAmount} lang={lang} prefix="−" />
                      </span>
                    </div>
                  </>
                )}

              <div className="flex items-center justify-between text-muted">
                <span>{t("cart.shipping")}</span>
                <span
                  className={
                    placedOrder.freeShipping ? "font-medium text-sage" : ""
                  }
                >
                  {placedOrder.freeShipping
                    ? t("cart.shippingFree")
                    : t("cart.shippingCalc")}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-4 pt-3">
                <span className="sb-label font-semibold tracking-[0.14em] text-ink uppercase">
                  {t("cart.total")}
                </span>
                <span className="font-display text-2xl font-bold tracking-[-0.015em] text-ink tabular-nums sm:text-3xl">
                  <Price value={placedOrder.total} lang={lang} />
                </span>
              </div>
            </div>
          </section>

          {/* Section 2: Delivery & Waybill (placed below order items) */}
          <section className="mt-9">
            <h2 className="pb-3.5 sb-meta font-semibold tracking-[0.15em] text-muted uppercase">
              {lang === "uk" ? "Доставка та деталі" : "Delivery & Details"}
            </h2>

            <dl className="divide-y divide-parchment-line border-y border-parchment-line sb-body">
              <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
                <dt className="shrink-0 sb-label font-medium tracking-[0.1em] text-muted uppercase">
                  {lang === "uk" ? "ТТН Нової Пошти" : "Nova Poshta Waybill"}
                </dt>
                <dd
                  className={
                    placedOrder.trackingNumber
                      ? "font-mono font-medium text-ink tabular-nums sm:text-right"
                      : "text-muted sm:text-right"
                  }
                >
                  {placedOrder.trackingNumber ||
                    (lang === "uk"
                      ? "З'явиться після відправлення"
                      : "Assigned upon dispatch")}
                </dd>
              </div>

              <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
                <dt className="shrink-0 sb-label font-medium tracking-[0.1em] text-muted uppercase">
                  {lang === "uk" ? "Доставка" : "Delivery"}
                </dt>
                <dd className="text-ink sm:text-right">
                  <span className="block">
                    {placedOrder.city}
                    {placedOrder.branch ? `, ${placedOrder.branch}` : ""}
                  </span>
                  {placedOrder.deliveryType && (
                    <span className="mt-0.5 block sb-label text-muted">
                      {deliveryTypeLabelMap[placedOrder.deliveryType]}
                    </span>
                  )}
                </dd>
              </div>

              {placedOrder.recipientName && (
                <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
                  <dt className="shrink-0 sb-label font-medium tracking-[0.1em] text-muted uppercase">
                    {lang === "uk" ? "Отримувач" : "Recipient"}
                  </dt>
                  <dd className="text-ink sm:text-right">
                    {placedOrder.recipientName}
                    {placedOrder.buyerPhone ? ` · ${placedOrder.buyerPhone}` : ""}
                  </dd>
                </div>
              )}

              {placedOrder.paymentMethod && (
                <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
                  <dt className="shrink-0 sb-label font-medium tracking-[0.1em] text-muted uppercase">
                    {lang === "uk" ? "Оплата" : "Payment"}
                  </dt>
                  <dd className="text-ink sm:text-right">
                    {paymentLabelMap[placedOrder.paymentMethod]}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {!user && placedOrder.buyerEmail && (
            <div className="mt-7 border-l-2 border-accent bg-accent-soft/50 px-5 py-4 sb-body text-ink-soft">
              <p>
                {lang === "uk" ? (
                  <>
                    Ми зберегли замовлення за адресою{" "}
                    <strong className="text-ink">{placedOrder.buyerEmail}</strong>. Увійдіть за
                    кодом на пошту або через Google, щоб бачити історію покупок та зберегти дані
                    доставки.
                  </>
                ) : (
                  <>
                    We saved this order under{" "}
                    <strong className="text-ink">{placedOrder.buyerEmail}</strong>. Sign in with an
                    email code or Google to track orders and save delivery details.
                  </>
                )}
              </p>
            </div>
          )}

          {/* Clean Action Hierarchy: Primary + Secondary + Quiet Catalog Link */}
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            {placedOrder.trackingUrl && (
              <ButtonLink
                href={placedOrder.trackingUrl}
                variant="primary"
                size="lg"
                iconRight={ArrowRight}
                className="whitespace-nowrap"
              >
                {lang === "uk" ? "Відстежити замовлення" : "Track Order"}
              </ButtonLink>
            )}
            <Button
              variant="secondary"
              size="lg"
              onClick={() => openOverlay("account")}
              className="whitespace-nowrap"
            >
              {user
                ? lang === "uk"
                  ? "Відкрити в кабінеті"
                  : "View in Account"
                : lang === "uk"
                  ? "Увійти в кабінет"
                  : "Sign In to Account"}
            </Button>
            <ButtonLink
              href="/catalog"
              variant="link"
              iconLeft={ArrowLeft}
              className="whitespace-nowrap text-muted hover:text-ink sm:ml-auto"
            >
              {t("checkout.backCatalog")}
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return <div data-header-theme="parchment" className="min-h-[85vh] bg-parchment" />;
  }

  return (
    <div
      data-header-theme="parchment"
      className="min-h-[85vh] bg-parchment sb-page-top-breadcrumb pb-28 lg:pb-24"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
        {/* Quiet Breadcrumb / Back link */}
        <div className="pb-6">
          <Link
            href="/catalog"
            className="inline-flex items-center gap-2 sb-meta font-medium tracking-[0.12em] text-muted uppercase transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{t("checkout.backCatalog")}</span>
          </Link>
        </div>

        {/* Editorial Title */}
        <div className="border-b border-parchment-line pb-8">
          <p className="eyebrow inline-flex items-center gap-2.5 text-ink/75">
            <span className="h-[1.5px] w-6 bg-accent" />
            <span>{t("checkout.eyebrow")}</span>
          </p>
          <h1 className="mt-2.5 font-display text-3xl leading-[1.06] font-bold tracking-[-0.015em] text-ink sm:text-4xl lg:text-5xl">
            {t("checkout.title")}
          </h1>
        </div>

        {cartItems.length === 0 ? (
          <div className="max-w-md py-16">
            <p className="font-display text-2xl font-bold tracking-[-0.015em] text-ink">
              {t("cart.emptyTitle")}
            </p>
            <p className="mt-2 text-(length:--sb-font-body) leading-relaxed text-muted">
              {t("cart.emptySub")}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/catalog"
                className="btn-tactile flex min-h-[50px] items-center justify-center gap-2 bg-aqua px-7 py-3.5 sb-label font-bold tracking-[0.14em] text-ink uppercase hover:bg-ink hover:text-pearl"
              >
                <span>{t("hero.ctaPrimary")}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
              </Link>
              <Link
                href="/quiz"
                className="btn-tactile flex min-h-[50px] items-center justify-center border border-parchment-line px-6 py-3.5 sb-label font-semibold tracking-[0.14em] text-ink uppercase hover:border-ink"
              >
                {t("hero.ctaSecondary")}
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-10 grid min-w-0 grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-14"
          >
            {/* Left: 3 Open Editorial Steps (Zero White Boxes) */}
            <div className="min-w-0 space-y-10 lg:col-span-7">
              {/* Quiet Auth Prompt if not signed in */}
              {!user && (
                <div className="flex flex-col items-start justify-between gap-4 border-b border-parchment-line pb-6 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <UserCheck
                      className="h-4 w-4 shrink-0 text-accent"
                      strokeWidth={1.7}
                    />
                    <p className="text-(length:--sb-font-label) leading-relaxed text-ink-soft sm:text-(length:--sb-font-body)">
                      {lang === "uk"
                        ? "Увійдіть за кодом на email або через Google, щоб зберегти ТТН і чек у кабінеті."
                        : "Sign in with an email code or Google to save tracking and receipts in your Account."}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openOverlay("account")}
                    className="shrink-0"
                  >
                    {lang === "uk" ? "Увійти" : "Sign In"}
                  </Button>
                </div>
              )}

              {/* Step 01: Recipient */}
              <section>
                <div className="flex items-baseline">
                  <span className="w-9 shrink-0 sb-body font-semibold tracking-[0.16em] text-accent tabular-nums">
                    01
                  </span>
                  <h2 className="sb-subsection-title font-bold text-ink">
                    {t("checkout.step1").replace(/^\d+\.\s*/, "")}
                  </h2>
                </div>

                <div className="mt-7 grid min-w-0 grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 sm:pl-9">
                  <FormField
                    id="chk-first-name"
                    label={lang === "uk" ? "Ім'я" : "First Name"}
                    required
                    labelClassName={labelClass}
                    error={resolveValidationMessage(deliveryErrors.firstName, lang)}
                  >
                    {(a11y) => (
                      <input
                        {...a11y}
                        type="text"
                        autoComplete="given-name"
                        value={firstName}
                        onChange={(e) => {
                          setFirstName(e.target.value);
                          setDeliveryErrors((prev) => ({ ...prev, firstName: undefined }));
                        }}
                        placeholder={lang === "uk" ? "Олена" : "Olena"}
                        className={`${inputClass} ${
                          deliveryErrors.firstName
                            ? "border-[var(--sb-danger)] focus:border-[var(--sb-danger)]"
                            : ""
                        }`}
                      />
                    )}
                  </FormField>
                  <FormField
                    id="chk-last-name"
                    label={lang === "uk" ? "Прізвище" : "Last Name"}
                    required
                    labelClassName={labelClass}
                    error={resolveValidationMessage(deliveryErrors.lastName, lang)}
                  >
                    {(a11y) => (
                      <input
                        {...a11y}
                        type="text"
                        autoComplete="family-name"
                        value={lastName}
                        onChange={(e) => {
                          setLastName(e.target.value);
                          setDeliveryErrors((prev) => ({ ...prev, lastName: undefined }));
                        }}
                        placeholder={lang === "uk" ? "Коваленко" : "Kovalenko"}
                        className={`${inputClass} ${
                          deliveryErrors.lastName
                            ? "border-[var(--sb-danger)] focus:border-[var(--sb-danger)]"
                            : ""
                        }`}
                      />
                    )}
                  </FormField>
                  <FormField
                    id="chk-email"
                    label="Email"
                    required
                    labelClassName={labelClass}
                    error={resolveValidationMessage(deliveryErrors.email, lang)}
                  >
                    {(a11y) => (
                      <input
                        {...a11y}
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setDeliveryErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="name@example.com"
                        className={`${inputClass} ${
                          deliveryErrors.email
                            ? "border-[var(--sb-danger)] focus:border-[var(--sb-danger)]"
                            : ""
                        }`}
                      />
                    )}
                  </FormField>
                  <div>
                    <label htmlFor="chk-phone" className={labelClass}>
                      {lang === "uk" ? "Телефон *" : "Phone *"}
                    </label>
                    <PhoneCountryInput
                      id="chk-phone"
                      variant="underline"
                      value={phone}
                      lang={lang}
                      error={resolveValidationMessage(deliveryErrors.phone, lang)}
                      onChange={(nextVal) => {
                        setPhone(nextVal);
                        setDeliveryErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                    />
                  </div>
                </div>
              </section>

              {/* Step 02: Nova Poshta */}
              <section className="border-t border-parchment-line pt-11">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div className="flex items-baseline">
                    <span className="w-9 shrink-0 sb-body font-semibold tracking-[0.16em] text-accent tabular-nums">
                      02
                    </span>
                    <h2 className="sb-subsection-title font-bold text-ink">
                      {t("checkout.step2").replace(/^\d+\.\s*/, "")}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-2 sb-body ${
                      freeShipping ? "font-medium text-sage" : "text-muted"
                    }`}
                  >
                    <Truck className="h-4 w-4" strokeWidth={1.6} />
                    {freeShipping ? (
                      <span>{t("cart.shippingFree")}</span>
                    ) : (
                      <span className="tabular-nums">
                        {lang === "uk"
                          ? `Безкоштовно від ${formatPrice(freeShippingThreshold, lang)}`
                          : `Free from ${formatPrice(freeShippingThreshold, lang)}`}
                      </span>
                    )}
                  </span>
                </div>

                <div className="min-w-0 sm:pl-9">
                {/* Editorial Underline Delivery Tabs (Consistent with Underline Inputs) */}
                <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 border-b border-parchment-line sm:gap-x-8">
                  {(
                    [
                      { id: "branch", uk: "Відділення", en: "Branch" },
                      { id: "locker", uk: "Поштомат", en: "Locker" },
                      { id: "courier", uk: "Кур'єр", en: "Courier" },
                    ] as const
                  ).map((opt) => {
                    const active = deliveryType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setDeliveryType(opt.id);
                          setBranchSchedule(null);
                          setDeliveryErrors((prev) => ({
                            ...prev,
                            branch: undefined,
                            street: undefined,
                            building: undefined,
                            flat: undefined,
                          }));
                          const savedForType = addresses.find(
                            (a) => a.deliveryType === opt.id
                          );
                          if (savedForType) {
                            if (savedForType.cityName) setCity(savedForType.cityName);
                            setCityRef(savedForType.cityRef ?? null);
                            if (opt.id === "courier") {
                              const split = splitCourierAddress(
                                savedForType.streetAddress ?? ""
                              );
                              setStreetName(split.street);
                              setStreetRef(savedForType.warehouseRef ?? null);
                              setBuildingNumber(split.building);
                              setFlat(split.flat);
                              setBranch(savedForType.streetAddress ?? "");
                              setBranchRef(null);
                            } else {
                              setBranch(savedForType.warehouseName ?? "");
                              setBranchRef(savedForType.warehouseRef ?? null);
                            }
                          } else {
                            setBranch("");
                            setBranchRef(null);
                            if (opt.id === "courier") {
                              setStreetName("");
                              setStreetRef(null);
                              setBuildingNumber("");
                              setFlat("");
                            }
                          }
                        }}
                        className={`relative pb-3.5 sb-label tracking-[0.12em] uppercase transition-colors ${
                          active
                            ? "font-bold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-accent"
                            : "font-medium text-muted hover:text-ink"
                        }`}
                      >
                        {opt[lang]}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-7 space-y-7">
                  <div>
                    <label htmlFor="chk-city" className={labelClass}>
                      {lang === "uk" ? "Місто (Нова Пошта)" : "City (Nova Poshta)"} *
                    </label>
                    <NovaPoshtaSelect
                      clearSearchLabel={lang === "uk" ? "Очистити пошук" : "Clear search"}
                      id="chk-city"
                      variant="underline"
                      value={city}
                      selectedKey={cityRef}
                      placeholder={
                        lang === "uk" ? "Оберіть місто…" : "Select a city…"
                      }
                      searchPlaceholder={
                        lang === "uk"
                          ? "Введіть назву міста…"
                          : "Type city name…"
                      }
                      emptyMessage={
                        lang === "uk" ? "Місто не знайдено" : "City not found"
                      }
                      loadingMessage={
                        lang === "uk" ? "Пошук міст…" : "Searching cities…"
                      }
                      fetchOptions={fetchCityOptions}
                      error={resolveValidationMessage(deliveryErrors.city, lang)}
                      onSelect={(opt) => {
                        setCity(opt.data.name);
                        setCityRef(opt.data.ref);
                        setBranch("");
                        setBranchRef(null);
                        setBranchSchedule(null);
                        setStreetName("");
                        setStreetRef(null);
                        setDeliveryErrors((prev) => ({
                          ...prev,
                          city: undefined,
                        }));
                      }}
                    />

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                      {POPULAR_CITIES.map((c) => {
                        const isSelected = city === c;
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={async () => {
                              popularCityAbortRef.current?.abort();
                              const controller = new AbortController();
                              popularCityAbortRef.current = controller;

                              setCity(c);
                              setCityRef(null);
                              setBranch("");
                              setBranchRef(null);
                              setBranchSchedule(null);
                              setStreetName("");
                              setStreetRef(null);
                              setDeliveryErrors((prev) => ({ ...prev, city: undefined }));
                              try {
                                const res = await fetch(
                                  `/api/delivery/nova-poshta/cities?q=${encodeURIComponent(c)}`,
                                  { signal: controller.signal }
                                );
                                const data = (await res.json()) as {
                                  cities?: Array<{ ref: string; name: string }>;
                                };
                                if (controller.signal.aborted) return;
                                const match =
                                  data.cities?.find((x) => x.name === c) ??
                                  data.cities?.[0];
                                setCityRef(match?.ref ?? null);
                              } catch (err) {
                                if (err instanceof DOMException && err.name === "AbortError") {
                                  return;
                                }
                                setCityRef(null);
                              }
                            }}
                            className={`border-b pb-0.5 sb-body transition-colors ${
                              isSelected
                                ? "border-accent font-semibold text-ink"
                                : "border-transparent text-muted hover:border-line-strong hover:text-ink"
                            }`}
                          >
                            {c}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {deliveryType === "courier" ? (
                    <div className="space-y-6">
                      <div>
                        <label htmlFor="chk-street" className={labelClass}>
                          {lang === "uk"
                            ? "Вулиця (Нова Пошта) *"
                            : "Street (Nova Poshta) *"}
                        </label>
                        <NovaPoshtaSelect
                          clearSearchLabel={lang === "uk" ? "Очистити пошук" : "Clear search"}
                          id="chk-street"
                          variant="underline"
                          value={streetName}
                          selectedKey={streetRef}
                          placeholder={
                            lang === "uk" ? "Оберіть вулицю…" : "Select a street…"
                          }
                          searchPlaceholder={
                            lang === "uk"
                              ? "Введіть назву вулиці…"
                              : "Type street name…"
                          }
                          emptyMessage={
                            lang === "uk"
                              ? "Вулицю не знайдено — перевірте правопис"
                              : "Street not found — check spelling"
                          }
                          loadingMessage={
                            lang === "uk" ? "Пошук вулиць…" : "Searching streets…"
                          }
                          minQueryLength={2}
                          minQueryHint={
                            lang === "uk"
                              ? "Введіть щонайменше 2 літери назви вулиці"
                              : "Enter at least 2 letters of the street name"
                          }
                          disabled={!cityRef}
                          fetchOptions={fetchStreetOptions}
                          error={resolveValidationMessage(deliveryErrors.street, lang)}
                          onSelect={(opt) => {
                            setStreetName(opt.data.fullName);
                            setStreetRef(opt.data.ref);
                            setDeliveryErrors((prev) => ({
                              ...prev,
                              street: undefined,
                            }));
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-8">
                        <div>
                          <label htmlFor="chk-building" className={labelClass}>
                            {lang === "uk" ? "Будинок *" : "Building *"}
                          </label>
                          <input
                            id="chk-building"
                            type="text"
                            required
                            value={buildingNumber}
                            onChange={(e) => {
                              setBuildingNumber(e.target.value);
                              setDeliveryErrors((prev) => ({
                                ...prev,
                                building: undefined,
                              }));
                            }}
                          aria-invalid={Boolean(deliveryErrors.building) || undefined}
                          aria-describedby={deliveryErrors.building ? "chk-building-error" : undefined}
                            placeholder={lang === "uk" ? "Напр. 15А" : "e.g. 15A"}
                            className={`${inputClass} ${
                              deliveryErrors.building
                                ? "border-[var(--sb-danger)] focus:border-[var(--sb-danger)]"
                                : ""
                            }`}
                          />
                          {deliveryErrors.building && (
                            <p id="chk-building-error" role="alert" className="mt-1.5 sb-body font-medium text-[var(--sb-danger)]">
                              {resolveValidationMessage(deliveryErrors.building, lang)}
                            </p>
                          )}
                        </div>
                        <div>
                          <label htmlFor="chk-flat" className={labelClass}>
                            {lang === "uk" ? "Квартира" : "Apartment"}
                          </label>
                          <input
                            id="chk-flat"
                            type="text"
                            value={flat}
                            onChange={(e) => {
                              setFlat(e.target.value);
                              setDeliveryErrors((prev) => ({
                                ...prev,
                                flat: undefined,
                              }));
                            }}
                          aria-invalid={Boolean(deliveryErrors.flat) || undefined}
                          aria-describedby={deliveryErrors.flat ? "chk-flat-error" : undefined}
                            placeholder={
                              lang === "uk" ? "Необов'язково" : "Optional"
                            }
                            className={`${inputClass} ${
                              deliveryErrors.flat
                                ? "border-[var(--sb-danger)] focus:border-[var(--sb-danger)]"
                                : ""
                            }`}
                          />
                          {deliveryErrors.flat && (
                            <p id="chk-flat-error" role="alert" className="mt-1.5 sb-body font-medium text-[var(--sb-danger)]">
                              {resolveValidationMessage(deliveryErrors.flat, lang)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="chk-branch" className={labelClass}>
                        {deliveryType === "locker"
                          ? lang === "uk"
                            ? "Поштомат Нової Пошти *"
                            : "Nova Poshta Locker *"
                          : lang === "uk"
                            ? "Відділення Нової Пошти *"
                            : "Nova Poshta Branch *"}
                      </label>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6">
                        <div className="min-w-0 flex-1">
                          <NovaPoshtaSelect
                            clearSearchLabel={lang === "uk" ? "Очистити пошук" : "Clear search"}
                            id="chk-branch"
                            variant="underline"
                            value={branch}
                            selectedKey={branchRef}
                            placeholder={
                              deliveryType === "locker"
                                ? lang === "uk"
                                  ? "Оберіть поштомат…"
                                  : "Select a locker…"
                                : lang === "uk"
                                  ? "Оберіть відділення…"
                                  : "Select a branch…"
                            }
                            searchPlaceholder={
                              deliveryType === "locker"
                                ? lang === "uk"
                                  ? "Введіть адресу або номер поштомату"
                                  : "Enter locker address or number"
                                : lang === "uk"
                                  ? "Введіть адресу або номер відділення"
                                  : "Enter branch address or number"
                            }
                            emptyMessage={
                              deliveryType === "locker"
                                ? lang === "uk"
                                  ? "Поштоматів за цим запитом не знайдено"
                                  : "No matching lockers found"
                                : lang === "uk"
                                  ? "Відділень за цим запитом не знайдено"
                                  : "No matching branches found"
                            }
                            loadingMessage={
                              lang === "uk" ? "Пошук у Новій Пошті…" : "Searching…"
                            }
                            disabled={!cityRef}
                            fetchOptions={fetchWarehouseOptions}
                            error={resolveValidationMessage(deliveryErrors.branch, lang)}
                            onSelect={(opt) => {
                              setBranch(opt.data.description);
                              setBranchRef(opt.data.ref);
                              setBranchSchedule(opt.data.schedule ?? null);
                              setDeliveryErrors((prev) => ({
                                ...prev,
                                branch: undefined,
                              }));
                            }}
                          />
                        </div>

                        <button
                          type="button"
                          disabled={!cityRef}
                          onClick={() => setMapModalOpen(true)}
                          className="inline-flex min-h-[52px] shrink-0 items-center gap-2 border-b border-accent py-3 sb-body font-semibold tracking-[0.08em] text-accent uppercase transition-colors hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <MapIcon className="h-4 w-4" strokeWidth={1.8} />
                          <span>
                            {lang === "uk" ? "Обрати на мапі" : "Choose on map"}
                          </span>
                        </button>
                      </div>

                      {branchSchedule &&
                        formatWarehouseSchedule(branchSchedule, lang).length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 sb-body text-muted">
                            <span className="inline-flex items-center gap-1.5 text-ink-soft">
                              <Clock className="h-4 w-4 text-accent" />
                              {lang === "uk" ? "Графік роботи:" : "Hours:"}
                            </span>
                            {formatWarehouseSchedule(branchSchedule, lang).map(
                              (row) => (
                                <span key={row.label} className="tabular-nums">
                                  <span className="font-medium text-ink">
                                    {row.label}:
                                  </span>{" "}
                                  {row.hours}
                                </span>
                              )
                            )}
                          </div>
                        )}
                    </div>
                  )}

                  {user && (
                    <label className="mt-2 inline-flex cursor-pointer items-center gap-3 sb-body-secondary text-ink-soft">
                      <input
                        type="checkbox"
                        checked={saveAsDefaultAddress}
                        onChange={(e) => setSaveAsDefaultAddress(e.target.checked)}
                        className="h-4 w-4 accent-ink"
                      />
                      <span>
                        {lang === "uk"
                          ? "Зберегти ці дані та адресу за замовчуванням в особистому кабінеті"
                          : "Save these details and address as default in my account"}
                      </span>
                    </label>
                  )}

                  {deliveryType !== "courier" && (
                    <NovaPoshtaMapModal
                      open={mapModalOpen}
                      lang={lang}
                      cityName={city}
                      cityRef={cityRef}
                      deliveryType={deliveryType}
                      selectedRef={branchRef}
                      onClose={() => setMapModalOpen(false)}
                      onConfirm={(wh) => {
                        setBranch(wh.description);
                        setBranchRef(wh.ref);
                        setBranchSchedule(wh.schedule ?? null);
                        setDeliveryErrors((prev) => ({
                          ...prev,
                          branch: undefined,
                        }));
                      }}
                    />
                  )}
                </div>
                </div>
              </section>

              {/* Step 03: Payment */}
              <section className="border-t border-parchment-line pt-11">
                <div className="flex items-baseline">
                  <span className="w-9 shrink-0 sb-body font-semibold tracking-[0.16em] text-accent tabular-nums">
                    03
                  </span>
                  <h2 className="sb-subsection-title font-bold text-ink">
                    {t("checkout.step3").replace(/^\d+\.\s*/, "")}
                  </h2>
                </div>

                <div className="mt-7 sm:pl-9">
                <div className="divide-y divide-parchment-line border-y border-parchment-line">
                  {(
                    [
                      {
                        id: "apple-monobank",
                        title: "Apple Pay / Google Pay / Monobank",
                        sub:
                          lang === "uk"
                            ? "Миттєва онлайн-оплата без комісії"
                            : "Instant zero-fee online checkout",
                      },
                      {
                        id: "card",
                        title:
                          lang === "uk"
                            ? "Банківська картка Visa / Mastercard"
                            : "Visa / Mastercard",
                        sub: "LiqPay / WayForPay",
                      },
                      {
                        id: "cod",
                        title:
                          lang === "uk"
                            ? "Оплата при отриманні (Нова Пошта)"
                            : "Pay on Pickup (Nova Poshta)",
                        sub:
                          lang === "uk"
                            ? "Комісія перевізника 20 ₴ + 2%"
                            : "Carrier fee applies",
                      },
                    ] as const
                  ).map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`flex w-full items-center gap-4 px-4 py-5 text-left transition-colors ${
                          active
                            ? "border-l-2 border-accent bg-accent-soft/45 pl-[14px]"
                            : "hover:bg-surface-soft/35"
                        }`}
                      >
                        {/* Architectural 90-degree selector */}
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-none border ${
                            active ? "border-ink" : "border-line-strong"
                          }`}
                        >
                          {active && (
                            <span className="h-2.5 w-2.5 rounded-none bg-accent" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="sb-body font-medium text-ink">
                            {pm.title}
                          </p>
                          <p className="mt-0.5 sb-body text-muted">{pm.sub}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                </div>
              </section>
            </div>

            {/* Right: Dedicated Sticky Order Summary Column (mirrors PDP Buy Column) */}
            <aside className="min-w-0 border-t border-parchment-line pt-10 lg:sticky lg:top-28 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display sb-lead font-bold tracking-[0.14em] text-ink uppercase">
                  {lang === "uk" ? "Ваше замовлення" : "Order Summary"}
                </h2>
                <button
                  type="button"
                  onClick={() => openOverlay("cart")}
                  className="sb-body text-muted underline underline-offset-4 transition-colors hover:text-ink"
                >
                  {lang === "uk" ? "Редагувати" : "Edit bag"}
                </button>
              </div>

              {/* Items with sharp 90° thumbnails */}
              <ul className="mt-5 divide-y divide-parchment-line border-t border-parchment-line">
                {cartItems.map((item) => {
                  if (item.kind === "bundle") {
                    const b = BUNDLES.find((x) => x.id === item.id);
                    if (!b) return null;
                    return (
                      <li
                        key={`sum-b-${b.id}`}
                        className="flex items-center gap-4 py-4"
                      >
                        <div className="h-[72px] w-[58px] shrink-0 overflow-hidden rounded-none bg-surface-soft">
                          <img
                            src={b.image}
                            srcSet={imageSrcSet(b.image)}
                            sizes="96px"
                            alt={b.name[lang]}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display sb-lead font-bold text-ink">
                            {b.name[lang]}
                          </p>
                          <p className="mt-0.5 sb-body text-muted tabular-nums">
                            {b.badge[lang]} · × {item.qty}
                          </p>
                        </div>
                        <span className="shrink-0 sb-lead font-semibold text-ink tabular-nums">
                          <Price value={b.bundlePrice * item.qty} lang={lang} />
                        </span>
                      </li>
                    );
                  }

                  const p = resolveProduct(item.id);
                  if (!p) return null;
                  const v = p.variants[item.variantIndex] ?? p.variants[0];
                  const price = (v ? v.price : p.price) * item.qty;

                  return (
                    <li
                      key={`sum-p-${p.id}-${item.variantIndex}`}
                      className="flex items-center gap-4 py-4"
                    >
                      <Link
                        href={`/product/${p.id}`}
                        className="h-[72px] w-[58px] shrink-0 overflow-hidden rounded-none bg-surface-soft"
                      >
                        <img
                          src={p.image}
                          srcSet={imageSrcSet(p.image)}
                          sizes="96px"
                          alt={p.name[lang]}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/product/${p.id}`}
                          className="block truncate font-display sb-lead font-bold text-ink transition-colors hover:text-accent"
                        >
                          {p.line ? p.line[lang] : p.name[lang]}
                        </Link>
                        <p className="mt-0.5 truncate sb-body text-muted tabular-nums">
                          {v ? `${v.label[lang]} · ` : ""}× {item.qty}
                        </p>
                      </div>
                      <span className="shrink-0 sb-lead font-semibold text-ink tabular-nums">
                        <Price value={price} lang={lang} />
                      </span>
                    </li>
                  );
                })}
              </ul>

              {/* Collapsible Promo Code */}
              <div className="border-t border-parchment-line py-4">
                {promoCode ? (
                  <div className="flex items-center justify-between sb-label">
                    <span className="font-semibold tracking-[0.1em] text-sage uppercase">
                      {promoCode} · −10%
                    </span>
                    <button
                      type="button"
                      onClick={clearPromo}
                      className="text-muted underline underline-offset-4 transition-colors hover:text-ink"
                    >
                      {t("cart.promoRemove")}
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setPromoOpen((prev) => !prev);
                        setPromoError(false);
                      }}
                      aria-expanded={promoOpen}
                      className="flex w-full items-center justify-between py-0.5 text-left sb-label font-medium tracking-[0.12em] text-ink-soft uppercase transition-colors hover:text-ink"
                    >
                      <span>{t("cart.promoToggle")}</span>
                      {promoOpen ? (
                        <Minus
                          className="h-3.5 w-3.5 text-muted"
                          strokeWidth={1.7}
                        />
                      ) : (
                        <Plus
                          className="h-3.5 w-3.5 text-muted"
                          strokeWidth={1.7}
                        />
                      )}
                    </button>

                    {promoOpen && (
                      <div className="mt-3">
                        <div className="flex items-stretch gap-2">
                          <input
                            type="text"
                            value={promoInput}
                            onChange={(e) => {
                              setPromoInput(e.target.value);
                              if (promoError) setPromoError(false);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleApplyPromo(e);
                              }
                            }}
                            aria-label={t("cart.promoPlaceholder")}
                            placeholder={t("cart.promoPlaceholder")}
                            className="min-w-0 flex-1 rounded-none border border-[var(--sb-border-control)] bg-transparent px-3.5 py-2.5 sb-body text-ink placeholder:text-[var(--sb-text-placeholder)] focus:border-[var(--sb-focus-ring)]"
                          />
                          <button
                            type="button"
                            onClick={handleApplyPromo}
                            className="btn-tactile shrink-0 border border-ink px-4 py-2.5 sb-meta font-semibold tracking-[0.12em] text-ink uppercase hover:bg-ink hover:text-pearl"
                          >
                            {t("cart.promoApply")}
                          </button>
                        </div>
                        {promoError && (
                          <p className="mt-2 sb-label text-muted">
                            {t("cart.promoInvalid")}
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Totals Breakdown */}
              <div className="space-y-2 border-t border-parchment-line pt-4 sb-label">
                <div className="flex items-center justify-between text-muted">
                  <span>{t("cart.subtotal")}</span>
                  <span className="tabular-nums">
                    <Price value={cartSubtotal} lang={lang} />
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex items-center justify-between font-medium text-sage">
                    <span className="inline-flex items-center gap-1.5">
                      <span>
                        {t("cart.discount")} ({promoCode})
                      </span>
                      <button
                        type="button"
                        onClick={clearPromo}
                        aria-label={t("cart.promoRemove")}
                        className="text-muted transition-colors hover:text-ink"
                      >
                        <X className="h-3 w-3" strokeWidth={1.8} />
                      </button>
                    </span>
                    <span className="tabular-nums">
                      <Price value={discountAmount} lang={lang} prefix="−" />
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-muted">
                  <span>{t("cart.shipping")}</span>
                  <span
                    className={
                      freeShipping ? "font-medium text-sage" : "tabular-nums"
                    }
                  >
                    {freeShipping
                      ? t("cart.shippingFree")
                      : t("cart.shippingCalc")}
                  </span>
                </div>

                {!freeShipping && (
                  <p className="pt-1 sb-label text-muted tabular-nums">
                    {lang === "uk"
                      ? `До безкоштовної доставки ще ${formatPrice(remaining, lang)}`
                      : `Add ${formatPrice(remaining, lang)} more for free shipping`}
                  </p>
                )}

                <div className="flex items-baseline justify-between border-t border-parchment-line pt-4">
                  <span className="sb-label font-semibold tracking-[0.14em] text-ink uppercase">
                    {t("cart.total")}
                  </span>
                  <span className="font-display text-2xl leading-none font-bold tracking-[-0.015em] text-ink tabular-nums">
                    <Price value={cartTotal} lang={lang} />
                  </span>
                </div>
              </div>

              {submitError && (
                <p className="mt-4 border-l-2 border-accent bg-accent-soft/60 px-3.5 py-2.5 sb-label font-medium text-ink">
                  {submitError}
                </p>
              )}

              {/* Signature Primary CTA */}
              <Button
                type="submit"
                variant="accent"
                size="lg"
                fullWidth
                iconLeft={Lock}
                loading={submitting}
                className="mt-6"
              >
                {submitting
                  ? lang === "uk"
                    ? "Оформлюємо замовлення..."
                    : "Placing order..."
                  : t("checkout.placeOrder")}
              </Button>

              <p className="mt-3.5 text-center sb-meta text-muted">
                {t("pdp.trustShipping")} · {t("pdp.trustBatch")}
              </p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
