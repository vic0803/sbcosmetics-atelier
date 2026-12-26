"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Gift,
  Heart,
  LogOut,
  Package,
  Pencil,
  RotateCcw,
  Sparkles,
  Truck,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  type GiftCertificate,
  type OrderLineItem,
  type OrderRecord,
  type SaveDeliveryAddressInput,
  type SavedAddress,
  type UserProfile,
  useStore,
} from "@/context/StoreContext";
import { getProductById, type Product } from "@/data/products";
import { buildRitualRecommendation, type QuizAnswers } from "@/data/quiz";
import type { Lang } from "@/lib/format";
import { Price } from "../Price";
import {
  formatUaPhoneDisplay,
  normalizeUaPhoneE164,
} from "@/lib/phone";
import { PhoneCountryInput } from "@/components/ui/PhoneCountryInput";
import { AuthPanel } from "./AuthPanel";
import { ProfileDeliverySection } from "./ProfileDeliverySection";
import { imageSrcSet } from "@/lib/responsive-image";

export type AccountPreviewMode = "live" | "empty" | "filled";
type AccountTab = "orders" | "wishlist" | "certificates" | "ritual" | "profile";

const VALID_TABS: AccountTab[] = [
  "orders",
  "wishlist",
  "certificates",
  "ritual",
  "profile",
];

function getTrackingStepIndex(status: OrderRecord["status"]): number {
  if (status === "processing") return 1;
  if (status === "shipped") return 2;
  return 3;
}

function resolveOrderItems(order: OrderRecord): Array<{
  product: Product;
  qty: number;
  unitPrice: number;
}> {
  const source: OrderLineItem[] =
    order.items && order.items.length > 0
      ? order.items
      : (order.productIds ?? []).map((productId) => ({ productId, qty: 1, variantIndex: 0 }));

  const resolved: Array<{
    product: Product;
    qty: number;
    unitPrice: number;
  }> = [];

  for (const item of source) {
    const product = getProductById(item.productId);
    if (!product) continue;
    const variant = product.variants[item.variantIndex ?? 0] ?? product.variants[0];
    resolved.push({
      product,
      qty: item.qty,
      unitPrice: variant ? variant.price : product.price,
    });
  }
  return resolved;
}

function getOrderStatusMeta(status: OrderRecord["status"], lang: Lang) {
  if (status === "delivered") {
    return {
      label: lang === "uk" ? "Доставлено" : "Delivered",
      cls: "text-sage",
    };
  }
  if (status === "shipped") {
    return {
      label: lang === "uk" ? "У дорозі" : "In Transit",
      cls: "text-accent",
    };
  }
  return {
    label: lang === "uk" ? "В обробці" : "Processing",
    cls: "text-ink-soft",
  };
}

const DEMO_EMPTY_USER: UserProfile = {
  provider: "google",
  name: "",
  email: "olena.kovalenko@gmail.com",
  phone: "",
  birthday: "",
  city: "",
  npBranch: "",
  deliveryType: "branch",
  emailVerified: true,
};

const DEMO_FILLED_USER: UserProfile = {
  provider: "apple",
  name: "Софія Мельник",
  email: "sofia.melnyk@icloud.com",
  phone: "+380 (67) 412-88-90",
  birthday: "",
  city: "Львів",
  npBranch: "Поштомат №24810 (вул. Коперника, 15)",
  deliveryType: "locker",
  emailVerified: true,
};

const DEMO_FILLED_QUIZ: QuizAnswers = {
  skinType: "dry",
  goal: "hydration",
  intensity: "complete",
  extra: "none",
};

const DEMO_FILLED_CERTIFICATES: GiftCertificate[] = [
  {
    code: "ATELIER-1000",
    amount: 1000,
    status: "active",
    validUntil: "31.12.2027",
    titleUk: "Подарунковий сертифікат Atelier",
    titleEn: "Atelier Gift Certificate",
  },
];

interface AccountPageClientProps {
  previewMode?: AccountPreviewMode;
  embedded?: boolean;
  onCloseDrawer?: () => void;
}

export function AccountPageClient({
  previewMode: initialPreviewMode = "live",
  embedded = false,
  onCloseDrawer,
}: AccountPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    lang,
    setLang,
    t,
    user: storeUser,
    addresses: storeAddresses,
    orders: storeOrders,
    wishlist: storeWishlist,
    certificates: storeCertificates,
    savedQuiz: storeQuiz,
    updateProfile,
    saveDeliveryAddress,
    setDefaultDeliveryAddress,
    activateCertificate,
    addProductToCart,
    addMultipleProductsToCart,
    toggleWishlist,
    openOverlay,
    showToast,
    logout,
  } = useStore();

  const [embeddedMode, setEmbeddedMode] = useState<AccountPreviewMode>(initialPreviewMode);
  const previewMode = embedded ? embeddedMode : initialPreviewMode;

  const demoFilledOrders: OrderRecord[] = useMemo(() => {
    const serum = getProductById("serum-gel");
    const dayCream = getProductById("day-cream");
    const toner = getProductById("toner-aloe");
    const eyeCream = getProductById("eye-cream");
    return [
      {
        id: "SB-2026-0918",
        date: "25.11.2026",
        status: "shipped",
        trackingNumber: "20 4510 7392 4418",
        city: "Львів",
        branch: "Поштомат №24810 (вул. Коперника, 15)",
        deliveryType: "locker",
        total: (toner?.price ?? 760) + (eyeCream?.price ?? 890),
        itemsSummary: [toner?.name[lang], eyeCream?.name[lang]].filter(Boolean).join(", "),
        productIds: ["toner-aloe", "eye-cream"],
        items: [
          { productId: "toner-aloe", qty: 1, variantIndex: 0 },
          { productId: "eye-cream", qty: 1, variantIndex: 0 },
        ],
      },
      {
        id: "SB-2026-0842",
        date: "14.11.2026",
        status: "delivered",
        trackingNumber: "20 4509 8841 2910",
        city: "Львів",
        branch: "Відділення №12 (вул. Сахарова, 42)",
        deliveryType: "branch",
        total: 2150,
        itemsSummary: [serum?.name[lang], dayCream?.name[lang]].filter(Boolean).join(", "),
        productIds: ["serum-gel", "day-cream"],
        items: [
          { productId: "serum-gel", qty: 1, variantIndex: 0 },
          { productId: "day-cream", qty: 1, variantIndex: 0 },
        ],
      },
    ];
  }, [lang]);

  const [emptyUserState, setEmptyUserState] = useState<UserProfile>(DEMO_EMPTY_USER);
  const [filledUserState, setFilledUserState] = useState<UserProfile>(DEMO_FILLED_USER);
  const [previewAddresses, setPreviewAddresses] = useState<SavedAddress[]>([
    {
      id: "demo-locker-1",
      carrier: "nova_poshta",
      deliveryType: "locker",
      cityName: "Львів",
      cityRef: "db5c88f5-391c-11dd-90d9-001a92567626",
      warehouseName: "Поштомат №24810 (вул. Коперника, 15)",
      warehouseRef: "demo-ref-locker",
      streetAddress: null,
      recipientName: "Софія Мельник",
      recipientPhone: "+380 (67) 412-88-90",
      isDefault: true,
    },
  ]);
  const [emptyAddresses, setEmptyAddresses] = useState<SavedAddress[]>([]);
  const [previewWishlist, setPreviewWishlist] = useState<string[]>(["serum-gel", "eye-cream"]);
  const [previewCerts, setPreviewCerts] = useState<GiftCertificate[]>(DEMO_FILLED_CERTIFICATES);

  const user =
    previewMode === "live"
      ? storeUser
      : previewMode === "empty"
        ? emptyUserState
        : filledUserState;

  const addresses =
    previewMode === "live"
      ? storeAddresses
      : previewMode === "empty"
        ? emptyAddresses
        : previewAddresses;

  const orders = useMemo(
    () =>
      previewMode === "live"
        ? storeOrders
        : previewMode === "empty"
          ? []
          : demoFilledOrders,
    [previewMode, storeOrders, demoFilledOrders]
  );

  // In live mode, wishlist is 100% synced with StoreContext (Catalog + PDP + Account)
  const wishlist =
    previewMode === "live" ? storeWishlist : previewMode === "filled" ? previewWishlist : [];
  const certificates =
    previewMode === "live" ? storeCertificates : previewMode === "filled" ? previewCerts : [];
  const savedQuiz =
    previewMode === "live" ? storeQuiz : previewMode === "filled" ? DEMO_FILLED_QUIZ : null;

  const basePath =
    previewMode === "empty"
      ? "/account/empty"
      : previewMode === "filled"
        ? "/account/demo"
        : "/account";

  const tabParam = !embedded ? (searchParams.get("tab") as AccountTab | null) : null;
  const hasExplicitTab = Boolean(tabParam && VALID_TABS.includes(tabParam));

  const [activeTab, setActiveTab] = useState<AccountTab>(
    hasExplicitTab && tabParam ? tabParam : "orders"
  );
  // Mobile uses Hub -> Detail; Desktop always shows Left Menu + Right Viewport
  const [mobileView, setMobileView] = useState<"hub" | "detail">(
    hasExplicitTab ? "detail" : "hub"
  );

  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const [deliveryDetailsOpen, setDeliveryDetailsOpen] = useState<Record<string, boolean>>({});
  const [copiedTtn, setCopiedTtn] = useState<string | null>(null);
  const [certInput, setCertInput] = useState("");

  const [editingContacts, setEditingContacts] = useState(false);

  const [firstNameEdit, setFirstNameEdit] = useState("");
  const [lastNameEdit, setLastNameEdit] = useState("");
  const [phoneEdit, setPhoneEdit] = useState("");
  const [birthdayEdit, setBirthdayEdit] = useState("");

  // Follow ?tab= (back/forward, deep links). State is adjusted during render, not in an effect.
  const tabSyncKey = embedded ? null : (tabParam ?? "");
  const [prevTabSyncKey, setPrevTabSyncKey] = useState<string | null | undefined>(undefined);
  if (tabSyncKey !== prevTabSyncKey) {
    setPrevTabSyncKey(tabSyncKey);
    if (tabSyncKey !== null) {
      if (tabParam && VALID_TABS.includes(tabParam)) {
        setActiveTab(tabParam);
        setMobileView("detail");
      } else {
        setMobileView("hub");
      }
    }
  }

  // Refill the contact editor whenever the signed-in profile object changes
  const [prevUser, setPrevUser] = useState<typeof user | undefined>(undefined);
  if (user !== prevUser) {
    setPrevUser(user);
    if (user) {
      const parts = user.name.trim().split(/\s+/).filter(Boolean);
      setFirstNameEdit(user.firstName ?? parts[0] ?? "");
      setLastNameEdit(user.lastName ?? (parts.length > 1 ? parts.slice(1).join(" ") : ""));
      setPhoneEdit(user.phone ? normalizeUaPhoneE164(user.phone) : "");
      setBirthdayEdit(user.birthday ?? "");
    }
  }

  const handleSelectTab = (next: AccountTab) => {
    setActiveTab(next);
    setMobileView("detail");
    setEditingContacts(false);
    if (!embedded) {
      router.replace(`${basePath}?tab=${next}`, { scroll: false });
    }
  };

  const handleBackToHub = () => {
    setMobileView("hub");
    setEditingContacts(false);
    if (!embedded) {
      router.replace(basePath, { scroll: false });
    }
  };

  const handleCopyTtn = async (orderId: string, ttn: string) => {
    const clean = ttn.replace(/\s+/g, "").trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedTtn(orderId);
      showToast(lang === "uk" ? "Номер ТТН скопійовано" : "Tracking number copied");
      setTimeout(() => setCopiedTtn((curr) => (curr === orderId ? null : curr)), 2000);
    } catch {
      showToast(lang === "uk" ? "Не вдалося скопіювати ТТН" : "Could not copy tracking number");
    }
  };

  const toggleHistoryOrder = (orderId: string) => {
    setExpandedHistory((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const toggleDeliveryDetails = (orderId: string) => {
    setDeliveryDetailsOpen((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const handleActivateCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    const code = certInput.trim().toUpperCase();
    if (!code) return;
    if (previewMode === "live") {
      if (activateCertificate(code)) setCertInput("");
      return;
    }
    if (code === "ATELIER-1000" || code === "SOPHIE-2000" || code === "ATELIER-500") {
      const amount = code === "SOPHIE-2000" ? 2000 : code === "ATELIER-1000" ? 1000 : 500;
      setPreviewCerts((prev) =>
        prev.some((c) => c.code === code)
          ? prev
          : [
              {
                code,
                amount,
                status: "active",
                validUntil: "31.12.2027",
                titleUk: "Подарунковий сертифікат Atelier",
                titleEn: "Atelier Gift Certificate",
              },
              ...prev,
            ]
      );
      showToast(
        lang === "uk" ? `Сертифікат ${code} активовано` : `Certificate ${code} activated`
      );
      setCertInput("");
    } else {
      showToast(
        lang === "uk"
          ? "Спробуйте демо-код ATELIER-1000 або SOPHIE-2000"
          : "Try demo code ATELIER-1000 or SOPHIE-2000"
      );
    }
  };

  const handleSaveContacts = (e: React.FormEvent) => {
    e.preventDefault();
    const fn = firstNameEdit.trim();
    const ln = lastNameEdit.trim();
    const patch = {
      firstName: fn,
      lastName: ln,
      name: [fn, ln].filter(Boolean).join(" "),
      phone: phoneEdit.trim() ? normalizeUaPhoneE164(phoneEdit) : "",
      birthday: birthdayEdit,
    };
    if (previewMode === "live") {
      updateProfile(patch);
    } else if (previewMode === "empty") {
      setEmptyUserState((prev) => ({ ...prev, ...patch }));
      showToast(lang === "uk" ? "Контакти збережено" : "Contacts saved");
    } else {
      setFilledUserState((prev) => ({ ...prev, ...patch }));
      showToast(lang === "uk" ? "Контакти збережено" : "Contacts saved");
    }
    setEditingContacts(false);
  };

  const handleSaveDeliveryAddress = async (
    input: SaveDeliveryAddressInput
  ): Promise<boolean> => {
    if (previewMode === "live") {
      return saveDeliveryAddress(input);
    }
    const setter = previewMode === "empty" ? setEmptyAddresses : setPreviewAddresses;
    const isCourier = input.deliveryType === "courier";
    setter((prev) => {
      const existing = prev.find((a) => a.deliveryType === input.deliveryType);
      const shouldBeDefault = Boolean(input.makeDefault || prev.length === 0 || existing?.isDefault);
      const nextItem: SavedAddress = {
        id: existing?.id ?? `demo-${input.deliveryType}-${Date.now()}`,
        carrier: isCourier ? "courier" : "nova_poshta",
        deliveryType: input.deliveryType,
        cityName: input.cityName.trim(),
        cityRef: input.cityRef ?? null,
        warehouseName: isCourier ? "" : (input.warehouseName ?? "").trim(),
        warehouseRef: isCourier ? null : (input.warehouseRef ?? null),
        streetAddress: isCourier ? (input.streetAddress ?? "").trim() : null,
        recipientName: user?.name ?? "",
        recipientPhone: user?.phone ?? "",
        isDefault: shouldBeDefault,
      };
      const others = prev
        .filter((a) => a.id !== nextItem.id)
        .map((a) => (shouldBeDefault ? { ...a, isDefault: false } : a));
      return shouldBeDefault ? [nextItem, ...others] : [...others, nextItem];
    });
    showToast(lang === "uk" ? "Дані доставки збережено" : "Delivery details saved");
    return true;
  };

  const handleSetDefaultDelivery = async (addressId: string): Promise<boolean> => {
    if (previewMode === "live") {
      return setDefaultDeliveryAddress(addressId);
    }
    const setter = previewMode === "empty" ? setEmptyAddresses : setPreviewAddresses;
    setter((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === addressId }))
    );
    showToast(
      lang === "uk" ? "Основний спосіб доставки оновлено" : "Default delivery updated"
    );
    return true;
  };

  const handleRemoveWishlist = (pid: string) => {
    if (previewMode === "live") {
      toggleWishlist(pid);
    } else {
      setPreviewWishlist((prev) => prev.filter((id) => id !== pid));
      showToast(t("common.removedFromWishlist"));
    }
  };

  const handleLogout = () => {
    if (previewMode === "live") {
      logout();
      setMobileView("hub");
    } else {
      showToast(
        lang === "uk"
          ? "У демо-режимі вихід вимкнено"
          : "Sign-out is disabled in preview mode"
      );
    }
  };

  const handleNavigateAway = () => {
    onCloseDrawer?.();
  };

  const savedRecommendation = savedQuiz ? buildRitualRecommendation(savedQuiz) : null;

  // Split orders into Current (processing / shipped) and Order History (delivered)
  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== "delivered"),
    [orders]
  );
  const pastOrders = useMemo(
    () => orders.filter((o) => o.status === "delivered"),
    [orders]
  );

  const previewSwitcher = (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-parchment-line pb-3 sb-label">
      <span className="font-semibold tracking-[0.08em] text-muted uppercase">
        {lang === "uk" ? "Стан:" : "State:"}
      </span>
      <div className="flex items-center gap-4 font-semibold tracking-[0.06em] uppercase">
        {embedded ? (
          <>
            {(
              [
                { id: "live", uk: "Живий", en: "Live" },
                { id: "filled", uk: "Заповнений", en: "Filled" },
                { id: "empty", uk: "Порожній", en: "Empty" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setEmbeddedMode(opt.id);
                  setMobileView("hub");
                  setEditingContacts(false);
                }}
                className={
                  previewMode === opt.id
                    ? "border-b-2 border-ink pb-0.5 text-ink"
                    : "text-muted hover:text-ink"
                }
              >
                {lang === "uk" ? opt.uk : opt.en}
              </button>
            ))}
          </>
        ) : (
          <>
            <Link
              href={`/account/empty${mobileView === "detail" ? `?tab=${activeTab}` : ""}`}
              className={
                previewMode === "empty"
                  ? "border-b-2 border-ink pb-0.5 text-ink"
                  : "text-muted hover:text-ink"
              }
            >
              {lang === "uk" ? "Порожній" : "Empty"}
            </Link>
            <Link
              href={`/account/demo${mobileView === "detail" ? `?tab=${activeTab}` : ""}`}
              className={
                previewMode === "filled"
                  ? "border-b-2 border-ink pb-0.5 text-ink"
                  : "text-muted hover:text-ink"
              }
            >
              {lang === "uk" ? "Заповнений" : "Filled"}
            </Link>
            <Link
              href="/account"
              className={
                previewMode === "live"
                  ? "border-b-2 border-ink pb-0.5 text-ink"
                  : "text-accent hover:text-ink"
              }
            >
              {lang === "uk" ? "Живий" : "Live"}
            </Link>
          </>
        )}
      </div>
    </div>
  );

  // Unauthenticated live state
  if (previewMode === "live" && !user) {
    if (embedded) {
      return (
        <div className="mx-auto max-w-[440px] py-2">
          {previewSwitcher}
          <AuthPanel
            compact
            onSuccess={() => {
              if (typeof window !== "undefined" && window.innerWidth < 1024) {
                onCloseDrawer?.();
                router.push("/account");
              } else {
                setActiveTab("orders");
              }
            }}
          />
        </div>
      );
    }

    return (
      <section
        data-header-theme="parchment"
        className="min-h-screen bg-parchment sb-page-top pb-24 pb-safe-nav"
      >
        <div className="mx-auto max-w-[520px] px-5 sm:px-8">
          <AuthPanel />
        </div>
      </section>
    );
  }

  if (!user) return null;

  const displayName = user.name.trim() || (lang === "uk" ? "Мій кабінет" : "My Account");
  const latestOrder = activeOrders[0] ?? pastOrders[0];
  const latestOrderItems = latestOrder ? resolveOrderItems(latestOrder) : [];
  const wishlistedProducts = wishlist
    .map((id) => getProductById(id))
    .filter((p): p is Product => Boolean(p));
  const activeCertCount = certificates.filter((c) => c.status === "active").length;

  const menuItems: Array<{
    id: AccountTab;
    label: string;
    icon: typeof Package;
    count?: number;
  }> = [
    { id: "orders", label: t("account.tabOrders"), icon: Package, count: orders.length },
    { id: "wishlist", label: t("account.tabWishlist"), icon: Heart, count: wishlist.length },
    { id: "ritual", label: t("account.tabRitual"), icon: Sparkles },
    {
      id: "certificates",
      label: t("account.tabCertificates"),
      icon: Gift,
      count: activeCertCount,
    },
    { id: "profile", label: t("account.tabProfile"), icon: UserIcon },
  ];

  const secondaryMobileItems = menuItems.filter(
    (item) => item.id === "ritual" || item.id === "certificates" || item.id === "profile"
  );

  // Shared right-side section content (rendered in Desktop right column AND Mobile detail view)
  const sectionContent = (
    <div className="min-w-0">
      {/* ==================== TAB 1: ORDERS (ПОТОЧНЕ ЗАМОВЛЕННЯ + ІСТОРІЯ ЗАМОВЛЕНЬ) ==================== */}
      {activeTab === "orders" && (
        <div className="space-y-8">
          <h1 className="sb-subsection-title font-semibold text-ink">
            {t("account.tabOrders")}
          </h1>

          {orders.length === 0 ? (
            <div className="border-t border-parchment-line pt-8">
              <p className="font-display text-(length:--sb-font-card-title) font-semibold text-ink">
                {lang === "uk"
                  ? "Ви ще не робили замовлень"
                  : "You haven't placed any orders yet"}
              </p>
              <p className="mt-2.5 max-w-md sb-body-secondary text-muted">
                {lang === "uk"
                  ? "Після оформлення покупки тут з'явиться поточне замовлення з трекінгом Нової Пошти та історія покупок."
                  : "Once you place an order, your active shipment tracking and order history will appear here."}
              </p>
              <Link
                href="/catalog"
                onClick={handleNavigateAway}
                className="btn-tactile mt-6 inline-flex items-center gap-2 bg-ink px-6 py-3.5 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
              >
                <span>{t("hero.ctaPrimary")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-9">
              {/* SECTION A: ПОТОЧНЕ ЗАМОВЛЕННЯ (Active / In-Transit) */}
              {activeOrders.length > 0 && (
                <div className="space-y-4">
                  <p className="sb-label font-semibold tracking-[0.14em] text-accent uppercase">
                    {activeOrders.length > 1
                      ? lang === "uk"
                        ? "Поточні замовлення"
                        : "Active Orders"
                      : lang === "uk"
                        ? "Поточне замовлення"
                        : "Current Order"}
                  </p>

                  {activeOrders.map((order) => {
                    const stepIdx = getTrackingStepIndex(order.status);
                    const steps = [
                      { uk: "Оформлено", en: "Placed" },
                      { uk: "Збирається", en: "Packing" },
                      { uk: "У дорозі", en: "In Transit" },
                      { uk: "Доставлено", en: "Delivered" },
                    ];
                    const lineItems = resolveOrderItems(order);
                    const statusMeta = getOrderStatusMeta(order.status, lang);

                    return (
                      <article
                        key={order.id}
                        className="space-y-5 border-t-2 border-accent bg-surface/80 pt-5 pb-6 px-4 sm:px-5"
                      >
                        {/* Header row: status, number, date, total */}
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <span className={`sb-body font-semibold ${statusMeta.cls}`}>
                              {statusMeta.label}
                            </span>
                            <span className="mx-2 text-line-strong">·</span>
                            <span className="sb-body text-muted tabular-nums">
                              № {order.id} ({order.date})
                            </span>
                          </div>
                          <span className="sb-lead font-semibold text-ink tabular-nums">
                            <Price value={order.total} lang={lang} />
                          </span>
                        </div>

                        {/* Live tracking progress bar */}
                        <div>
                          <div className="grid grid-cols-4 gap-2">
                            {steps.map((st, i) => {
                              const done = i <= stepIdx;
                              const current = i === stepIdx;
                              return (
                                <div key={st.en} className="space-y-1.5">
                                  <div
                                    className={`h-[2px] w-full ${
                                      done ? "bg-accent" : "bg-line"
                                    }`}
                                  />
                                  <p
                                    className={`text-(length:--sb-font-label) leading-tight ${
                                      current
                                        ? "font-semibold text-accent"
                                        : done
                                          ? "font-medium text-ink"
                                          : "text-muted"
                                    }`}
                                  >
                                    {lang === "uk" ? st.uk : st.en}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Tracking number + branch */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-parchment-line py-3">
                          <div className="flex items-start gap-2 sb-body text-ink">
                            <Truck
                              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                              strokeWidth={1.7}
                            />
                            <span>
                              {order.city}, {order.branch}
                            </span>
                          </div>
                          {order.trackingNumber?.trim() ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyTtn(order.id, order.trackingNumber)
                              }
                              className="inline-flex items-center gap-1.5 sb-body font-semibold text-accent transition-colors hover:text-ink tabular-nums"
                            >
                              <span>ТТН {order.trackingNumber}</span>
                              {copiedTtn === order.id ? (
                                <Check className="h-4 w-4" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="sb-label text-muted">
                              {lang === "uk"
                                ? "ТТН формується…"
                                : "Tracking pending…"}
                            </span>
                          )}
                        </div>

                        {/* Per-product rows with bottle thumbnails */}
                        {lineItems.length > 0 && (
                          <ul className="divide-y divide-parchment-line">
                            {lineItems.map(({ product, qty, unitPrice }) => (
                              <li
                                key={product.id}
                                className="flex items-center gap-3.5 py-2.5 first:pt-0 last:pb-0"
                              >
                                <Link
                                  href={`/product/${product.id}`}
                                  onClick={handleNavigateAway}
                                  className="shrink-0"
                                >
                                  <img
                                    src={product.image}
                                    srcSet={imageSrcSet(product.image)}
                                    sizes="96px"
                                    alt={product.name[lang]}
                                    className="h-14 w-11 rounded-none object-cover bg-paper"
                                  />
                                </Link>
                                <div className="min-w-0 flex-1">
                                  <Link
                                    href={`/product/${product.id}`}
                                    onClick={handleNavigateAway}
                                    className="block truncate sb-body-secondary font-semibold text-ink hover:text-accent"
                                  >
                                    {product.line ? product.line[lang] : product.name[lang]}
                                  </Link>
                                  <p className="mt-0.5 truncate sb-body text-muted">
                                    {product.variants[0]?.label[lang] ??
                                      product.productType[lang]}{" "}
                                    · {qty} {t("cart.perUnit")}
                                  </p>
                                </div>
                                <span className="shrink-0 sb-body font-semibold text-ink tabular-nums">
                                  <Price value={unitPrice * qty} lang={lang} />
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {/* SECTION B: ІСТОРІЯ ЗАМОВЛЕНЬ (Delivered / Completed) */}
              {pastOrders.length > 0 && (
                <div className="space-y-3">
                  <p className="sb-label font-semibold tracking-[0.14em] text-muted uppercase">
                    {lang === "uk" ? "Історія замовлень" : "Order History"}
                  </p>

                  <div className="divide-y divide-parchment-line border-y border-parchment-line">
                    {pastOrders.map((order) => {
                      const isExpanded = expandedHistory[order.id] ?? false;
                      const isDeliveryOpen = deliveryDetailsOpen[order.id] ?? false;
                      const lineItems = resolveOrderItems(order);

                      return (
                        <article key={order.id}>
                          <button
                            type="button"
                            onClick={() => toggleHistoryOrder(order.id)}
                            className="flex w-full items-center gap-4 py-4 text-left transition-colors hover:bg-surface/60"
                          >
                            {lineItems.length > 0 && (
                              <div className="flex shrink-0 items-center gap-1.5">
                                {lineItems.slice(0, 2).map(({ product }) => (
                                  <img
                                    key={product.id}
                                    src={product.image}
                                    srcSet={imageSrcSet(product.image)}
                                    sizes="96px"
                                    alt={product.name[lang]}
                                    className="h-14 w-11 rounded-none object-cover bg-paper"
                                  />
                                ))}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                                <span className="sb-body font-semibold text-sage">
                                  {lang === "uk" ? "Доставлено" : "Delivered"}
                                </span>
                                <span className="sb-body text-muted tabular-nums">
                                  {order.date}
                                </span>
                              </div>
                              <p className="mt-0.5 sb-label text-muted tabular-nums">
                                № {order.id}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              <span className="sb-body-secondary font-semibold text-ink tabular-nums">
                                <Price value={order.total} lang={lang} />
                              </span>
                              <ChevronDown
                                className={`h-4 w-4 text-muted transition-transform duration-[var(--motion-fast)] ${
                                  isExpanded ? "rotate-180 text-ink" : ""
                                }`}
                              />
                            </div>
                          </button>

                          {isExpanded && (
                            <div className="pb-5 pt-1">
                              {lineItems.length > 0 ? (
                                <ul className="divide-y divide-parchment-line bg-surface/70 px-4">
                                  {lineItems.map(({ product, qty, unitPrice }) => (
                                    <li
                                      key={product.id}
                                      className="flex items-center gap-3.5 py-3"
                                    >
                                      <Link
                                        href={`/product/${product.id}`}
                                        onClick={handleNavigateAway}
                                        className="shrink-0"
                                      >
                                        <img
                                          src={product.image}
                                          srcSet={imageSrcSet(product.image)}
                                          sizes="96px"
                                          alt={product.name[lang]}
                                          className="h-14 w-11 rounded-none object-cover bg-paper"
                                        />
                                      </Link>
                                      <div className="min-w-0 flex-1">
                                        <Link
                                          href={`/product/${product.id}`}
                                          onClick={handleNavigateAway}
                                          className="block truncate sb-body-secondary font-semibold text-ink hover:text-accent"
                                        >
                                          {product.line
                                            ? product.line[lang]
                                            : product.name[lang]}
                                        </Link>
                                        <p className="mt-0.5 truncate sb-body text-muted">
                                          {product.variants[0]?.label[lang] ??
                                            product.productType[lang]}{" "}
                                          · {qty} {t("cart.perUnit")}
                                        </p>
                                      </div>
                                      <span className="shrink-0 sb-body font-semibold text-ink tabular-nums">
                                        <Price value={unitPrice * qty} lang={lang} />
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="sb-body-secondary text-ink">{order.itemsSummary}</p>
                              )}

                              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                <button
                                  type="button"
                                  onClick={() => toggleDeliveryDetails(order.id)}
                                  className="inline-flex items-center gap-1.5 sb-body font-semibold text-muted transition-colors hover:text-ink"
                                >
                                  <span>
                                    {lang === "uk" ? "Деталі доставки" : "Delivery details"}
                                  </span>
                                  <ChevronDown
                                    className={`h-4 w-4 transition-transform ${
                                      isDeliveryOpen ? "rotate-180" : ""
                                    }`}
                                  />
                                </button>

                                {order.productIds && order.productIds.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      addMultipleProductsToCart(
                                        order.productIds!,
                                        lang === "uk"
                                          ? "Засоби з замовлення додано у кошик"
                                          : "Order items added to bag"
                                      );
                                      openOverlay("cart");
                                    }}
                                    className="btn-tactile inline-flex items-center gap-2 bg-ink px-4 py-2.5 sb-label font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>
                                      {lang === "uk" ? "Повторити замовлення" : "Reorder"}
                                    </span>
                                  </button>
                                )}
                              </div>

                              {isDeliveryOpen && (
                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-parchment-line pt-3 sb-body">
                                  <p className="text-ink">
                                    {order.city}, {order.branch}
                                  </p>
                                  {order.trackingNumber?.trim() ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopyTtn(
                                          order.id,
                                          order.trackingNumber
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 sb-body font-medium text-accent transition-colors hover:text-ink tabular-nums"
                                    >
                                      <span>ТТН {order.trackingNumber}</span>
                                      {copiedTtn === order.id ? (
                                        <Check className="h-3.5 w-3.5" />
                                      ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  ) : (
                                    <span className="sb-label text-muted">
                                      {lang === "uk"
                                        ? "ТТН очікується"
                                        : "Tracking pending"}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: WISHLIST (COMPACT HORIZONTAL CARDS, SYNCED WITH SITE) ==================== */}
      {activeTab === "wishlist" && (
        <div className="space-y-6">
          <h1 className="sb-subsection-title font-semibold text-ink">
            {t("account.tabWishlist")}
          </h1>

          {wishlistedProducts.length === 0 ? (
            <div className="border-t border-parchment-line pt-8">
              <p className="font-display text-(length:--sb-font-card-title) font-semibold text-ink">
                {lang === "uk" ? "Список обраного порожній" : "Your wishlist is empty"}
              </p>
              <p className="mt-2.5 max-w-md sb-body-secondary text-muted">
                {lang === "uk"
                  ? "Натисніть сердечко на будь-якому засобі в каталозі або на сторінці продукту — він одразу з'явиться тут."
                  : "Tap the heart on any formula in the catalog or product page and it will appear here immediately."}
              </p>
              <Link
                href="/catalog"
                onClick={handleNavigateAway}
                className="btn-tactile mt-6 inline-flex items-center gap-2 bg-ink px-6 py-3.5 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
              >
                <span>{t("hero.ctaPrimary")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-parchment-line border-y border-parchment-line">
              {wishlistedProducts.map((p) => {
                const volume = p.variants[0]?.label[lang];
                return (
                  <article
                    key={p.id}
                    className="relative flex items-stretch gap-4 py-4"
                  >
                    <Link
                      href={`/product/${p.id}`}
                      onClick={handleNavigateAway}
                      className="block w-[100px] shrink-0 overflow-hidden bg-paper sm:w-[108px]"
                    >
                      <img
                        src={p.image}
                        srcSet={imageSrcSet(p.image)}
                        sizes="96px"
                        alt={p.name[lang]}
                        className="h-[126px] w-full rounded-none object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 pr-9">
                      <div>
                        <Link
                          href={`/product/${p.id}`}
                          onClick={handleNavigateAway}
                          className="block truncate font-display sb-body font-semibold text-ink transition-colors hover:text-accent"
                        >
                          {p.line ? p.line[lang] : p.name[lang]}
                        </Link>
                        {volume && <p className="mt-0.5 sb-body text-muted">{volume}</p>}
                        <p className="mt-1.5 sb-body-secondary font-semibold text-ink tabular-nums">
                          <Price value={p.price} lang={lang} />
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => addProductToCart(p.id, 1, 0)}
                        className="btn-tactile mt-3 inline-flex w-fit items-center bg-ink px-4 py-2.5 sb-label font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
                      >
                        {lang === "uk" ? "До кошика" : "Add to Bag"}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveWishlist(p.id)}
                      aria-label={
                        lang === "uk" ? "Прибрати з обраного" : "Remove from wishlist"
                      }
                      className="absolute right-0 top-4 flex h-9 w-9 items-center justify-center rounded-none text-accent transition-opacity hover:opacity-70"
                    >
                      <Heart className="h-[18px] w-[18px] fill-current" strokeWidth={1.7} />
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: PERSONAL RITUAL ==================== */}
      {activeTab === "ritual" && (
        <div className="space-y-6">
          <h1 className="sb-subsection-title font-semibold text-ink">
            {t("account.tabRitual")}
          </h1>

          {savedRecommendation ? (
            <div className="space-y-6">
              <div className="border-l-2 border-accent pl-4">
                <p className="eyebrow text-accent">
                  {lang === "uk" ? "Персональний протокол" : "Personal Protocol"}
                </p>
                <h2 className="mt-1.5 font-display text-(length:--sb-font-card-title) font-semibold text-ink">
                  {savedRecommendation.title[lang]}
                </h2>
                <p className="mt-1.5 sb-body-secondary text-ink-soft">
                  {savedRecommendation.summary[lang]}
                </p>
              </div>

              <ul className="divide-y divide-parchment-line border-y border-parchment-line">
                {savedRecommendation.steps.map((s, index) => (
                  <li key={s.product.id} className="flex items-center gap-3.5 py-4">
                    <span className="w-6 sb-body font-semibold text-accent tabular-nums">
                      0{index + 1}
                    </span>
                    <img
                      src={s.product.image}
                      srcSet={imageSrcSet(s.product.image)}
                      sizes="96px"
                      alt={s.product.name[lang]}
                      className="h-14 w-11 shrink-0 rounded-none object-cover bg-paper"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="sb-label font-semibold tracking-[0.1em] text-muted uppercase">
                        {s.slot[lang]}
                      </p>
                      <Link
                        href={`/product/${s.product.id}`}
                        onClick={handleNavigateAway}
                        className="mt-0.5 block truncate font-display sb-lead font-semibold text-ink hover:text-accent"
                      >
                        {s.product.line ? s.product.line[lang] : s.product.name[lang]}
                      </Link>
                    </div>
                    <span className="sb-body-secondary font-semibold text-ink tabular-nums">
                      <Price value={s.product.price} lang={lang} />
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    addMultipleProductsToCart(
                      savedRecommendation.steps.map((s) => s.product.id)
                    );
                    openOverlay("cart");
                  }}
                  className="btn-tactile bg-ink px-6 py-3.5 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
                >
                  {lang === "uk" ? "Додати весь ритуал у кошик" : "Add Full Ritual to Bag"}
                </button>
                <Link
                  href="/quiz"
                  onClick={handleNavigateAway}
                  className="rounded-none border border-line-strong px-5 py-3.5 sb-meta font-semibold tracking-[0.12em] text-ink uppercase transition-colors hover:border-ink"
                >
                  {lang === "uk" ? "Оновити підбір" : "Retake Quiz"}
                </Link>
              </div>
            </div>
          ) : (
            <div className="border-t border-parchment-line pt-8">
              <p className="max-w-md font-display text-(length:--sb-font-card-title) font-semibold leading-snug text-ink">
                {lang === "uk"
                  ? "Підберіть догляд для своєї шкіри за 30 секунд"
                  : "Find your tailored skincare routine in 30 seconds"}
              </p>
              <Link
                href="/quiz"
                onClick={handleNavigateAway}
                className="btn-tactile mt-6 inline-flex items-center gap-2 bg-ink px-6 py-3.5 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
              >
                <span>{lang === "uk" ? "Підібрати догляд" : "Find My Routine"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: GIFT CERTIFICATES ==================== */}
      {activeTab === "certificates" && (
        <div className="space-y-7">
          <h1 className="sb-subsection-title font-semibold text-ink">
            {lang === "uk" ? "Подарункові сертифікати" : "Gift Certificates"}
          </h1>

          <form
            onSubmit={handleActivateCertificate}
            className="border-y border-parchment-line py-5"
          >
            <label
              htmlFor="cert-code"
              className="block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
            >
              {lang === "uk" ? "Активувати сертифікат" : "Redeem Certificate Code"}
            </label>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                id="cert-code"
                type="text"
                value={certInput}
                onChange={(e) => setCertInput(e.target.value)}
                placeholder={
                  lang === "uk"
                    ? "Введіть код (наприклад, ATELIER-1000)"
                    : "Enter code (e.g. ATELIER-1000)"
                }
                className="flex-1 rounded-none border border-line bg-surface px-4 py-3 sb-lead text-ink uppercase placeholder:normal-case placeholder:text-[var(--sb-text-placeholder)] focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
              />
              <button
                type="submit"
                className="btn-tactile shrink-0 bg-ink px-6 py-3 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
              >
                {lang === "uk" ? "Активувати" : "Activate"}
              </button>
            </div>
          </form>

          {certificates.length === 0 ? (
            <p className="sb-body-secondary text-muted">
              {lang === "uk"
                ? "Якщо ви отримали подарунковий сертифікат Sophie Bilynska — введіть його код у полі вище, щоб прив'язати до акаунта."
                : "If you received a Sophie Bilynska gift certificate, enter its code above to link it to your account."}
            </p>
          ) : (
            <div className="space-y-4">
              {certificates.map((cert) => (
                <div
                  key={cert.code}
                  className="flex flex-col justify-between bg-ink p-6 text-pearl"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="eyebrow text-accent">Sophie Bilynska Atelier</p>
                      <p className="mt-1.5 font-display text-(length:--sb-font-card-title) font-semibold text-pearl">
                        {lang === "uk" ? cert.titleUk : cert.titleEn}
                      </p>
                    </div>
                    <span className="border border-accent/40 px-2.5 py-1 sb-label font-semibold tracking-[0.1em] text-accent uppercase">
                      {lang === "uk" ? "Активний" : "Active"}
                    </span>
                  </div>

                  <div className="mt-7 flex items-end justify-between border-t border-pearl/15 pt-4">
                    <div>
                      <p className="sb-label tracking-[0.1em] text-pearl/60 uppercase">
                        {lang === "uk" ? "Код" : "Code"}
                      </p>
                      <p className="mt-0.5 sb-body-secondary font-semibold tracking-[0.1em] text-pearl tabular-nums">
                        {cert.code}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-(length:--sb-font-subsection-title) font-semibold text-accent tabular-nums">
                        <Price value={cert.amount} lang={lang} />
                      </p>
                      <p className="sb-label text-pearl/65 tabular-nums">
                        {lang === "uk" ? "Діє до" : "Valid until"} {cert.validUntil}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: PERSONAL INFO (КОНТАКТИ + ДОСТАВКА) ==================== */}
      {activeTab === "profile" && (
        <div className="space-y-8">
          <h1 className="sb-subsection-title font-semibold text-ink">
            {t("account.tabProfile")}
          </h1>

          {/* Block 1: Контакти */}
          <div className="border-t border-parchment-line pt-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="sb-body font-semibold tracking-[0.08em] text-ink uppercase">
                {lang === "uk" ? "Контакти" : "Contacts"}
              </h2>
              {!editingContacts && (
                <button
                  type="button"
                  onClick={() => setEditingContacts(true)}
                  className="inline-flex items-center gap-1.5 sb-body font-semibold text-ink transition-colors hover:text-accent"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span>{lang === "uk" ? "Редагувати" : "Edit"}</span>
                </button>
              )}
            </div>

            {!editingContacts ? (
              <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                <div>
                  <p className="sb-body text-muted">E-mail</p>
                  <p className="mt-0.5 sb-lead font-medium text-ink">{user.email}</p>
                </div>
                {(user.firstName?.trim() || user.name.trim()) && (
                  <div>
                    <p className="sb-body text-muted">
                      {lang === "uk" ? "Ім'я та прізвище" : "First & Last Name"}
                    </p>
                    <p className="mt-0.5 sb-lead font-medium text-ink">
                      {[user.firstName, user.lastName].filter(Boolean).join(" ") || user.name}
                    </p>
                  </div>
                )}
                {user.phone.trim() && (
                  <div>
                    <p className="sb-body text-muted">
                      {lang === "uk" ? "Телефон" : "Phone"}
                    </p>
                    <p className="mt-0.5 sb-lead font-medium text-ink tabular-nums">
                      {formatUaPhoneDisplay(user.phone)}
                    </p>
                  </div>
                )}
                {user.birthday && (
                  <div>
                    <p className="sb-body text-muted">
                      {lang === "uk" ? "День народження" : "Birthday"}
                    </p>
                    <p className="mt-0.5 sb-lead font-medium text-ink tabular-nums">
                      {user.birthday}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveContacts} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prof-email"
                      className="mb-1.5 block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
                    >
                      E-mail{" "}
                      <span className="font-normal normal-case tracking-normal text-muted">
                        — {lang === "uk" ? "ключ входу, не змінюється" : "sign-in key, read-only"}
                      </span>
                    </label>
                    <input
                      id="prof-email"
                      type="email"
                      value={user.email}
                      readOnly
                      disabled
                      className="w-full cursor-not-allowed rounded-none border border-line bg-parchment px-4 py-3 sb-lead text-muted"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-first-name"
                      className="mb-1.5 block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
                    >
                      {lang === "uk" ? "Ім'я" : "First Name"}
                    </label>
                    <input
                      id="prof-first-name"
                      type="text"
                      value={firstNameEdit}
                      onChange={(e) => setFirstNameEdit(e.target.value)}
                      placeholder={lang === "uk" ? "Олена" : "Olena"}
                      className="w-full rounded-none border border-line bg-surface px-4 py-3 sb-lead text-ink focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-last-name"
                      className="mb-1.5 block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
                    >
                      {lang === "uk" ? "Прізвище" : "Last Name"}
                    </label>
                    <input
                      id="prof-last-name"
                      type="text"
                      value={lastNameEdit}
                      onChange={(e) => setLastNameEdit(e.target.value)}
                      placeholder={lang === "uk" ? "Коваленко" : "Kovalenko"}
                      className="w-full rounded-none border border-line bg-surface px-4 py-3 sb-lead text-ink focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-phone"
                      className="mb-1.5 block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
                    >
                      {lang === "uk" ? "Телефон" : "Phone"}
                    </label>
                    <PhoneCountryInput
                      id="prof-phone"
                      value={phoneEdit}
                      lang={lang}
                      onChange={setPhoneEdit}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-birthday"
                      className="mb-1.5 block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
                    >
                      {lang === "uk" ? "День народження" : "Birthday"}{" "}
                      <span className="font-normal normal-case tracking-normal text-muted">
                        — {lang === "uk" ? "необов'язково" : "optional"}
                      </span>
                    </label>
                    <input
                      id="prof-birthday"
                      type="date"
                      value={birthdayEdit}
                      onChange={(e) => setBirthdayEdit(e.target.value)}
                      className="w-full rounded-none border border-line bg-surface px-4 py-3 sb-lead text-ink focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
                    />
                  </div>
                  <div>
                    <p className="mb-1.5 sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase">
                      {lang === "uk" ? "Мова спілкування" : "Language"}
                    </p>
                    <div className="grid grid-cols-2 border border-line bg-surface">
                      <button
                        type="button"
                        onClick={() => setLang("uk")}
                        className={`py-3 sb-body font-semibold uppercase ${
                          lang === "uk" ? "bg-ink text-pearl" : "text-muted hover:text-ink"
                        }`}
                      >
                        Українська
                      </button>
                      <button
                        type="button"
                        onClick={() => setLang("en")}
                        className={`py-3 sb-body font-semibold uppercase ${
                          lang === "en" ? "bg-ink text-pearl" : "text-muted hover:text-ink"
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="btn-tactile bg-ink px-6 py-3 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
                  >
                    {t("common.save")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingContacts(false)}
                    className="rounded-none border border-line-strong px-5 py-3 sb-meta font-semibold tracking-[0.12em] text-ink uppercase hover:border-ink"
                  >
                    {lang === "uk" ? "Скасувати" : "Cancel"}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Block 2: Доставка */}
          <ProfileDeliverySection
            lang={lang}
            addresses={addresses}
            onSaveAddress={handleSaveDeliveryAddress}
            onSetDefault={handleSetDefaultDelivery}
            saveLabel={t("common.save")}
          />
        </div>
      )}
    </div>
  );

  const cabinetInner = (
    <div>
      {!embedded && previewMode !== "live" && previewSwitcher}

      {/* ==================== MOBILE HUB (< lg, unboxed hairline rhythm) ==================== */}
      <div className={mobileView === "hub" ? "block lg:hidden" : "hidden"}>
        {!embedded && (
          <div className="pb-5">
            <h1 className="sb-subsection-title font-semibold text-ink">
              {displayName}
            </h1>
            <p className="mt-1 sb-body text-muted">{user.email}</p>
          </div>
        )}

        <div className="divide-y divide-parchment-line border-y border-parchment-line">
          {/* Primary visual row: Latest Order */}
          {latestOrder ? (
            <button
              type="button"
              onClick={() => handleSelectTab("orders")}
              className="flex w-full items-center gap-4 py-4 text-left transition-colors active:bg-surface/60"
            >
              <div className="flex shrink-0 items-center gap-2">
                {latestOrderItems.slice(0, 2).map(({ product }) => (
                  <img
                    key={product.id}
                    src={product.image}
                    srcSet={imageSrcSet(product.image)}
                    sizes="96px"
                    alt={product.name[lang]}
                    className="h-16 w-12 rounded-none object-cover bg-paper"
                  />
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`sb-body font-semibold ${
                    getOrderStatusMeta(latestOrder.status, lang).cls
                  }`}
                >
                  {getOrderStatusMeta(latestOrder.status, lang).label}
                </p>
                <p className="mt-0.5 sb-body text-muted tabular-nums">{latestOrder.date}</p>
                <p className="mt-1 sb-body-secondary font-semibold text-ink tabular-nums">
                  <Price value={latestOrder.total} lang={lang} />
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.6} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectTab("orders")}
              className="flex w-full items-center justify-between py-4 text-left"
            >
              <span className="flex items-center gap-3.5">
                <Package className="h-5 w-5 text-ink-soft" strokeWidth={1.6} />
                <span className="sb-lead font-medium text-ink">{t("account.tabOrders")}</span>
              </span>
              <ChevronRight className="h-5 w-5 text-muted" strokeWidth={1.6} />
            </button>
          )}

          {/* Secondary visual row: Wishlist */}
          {wishlistedProducts.length > 0 ? (
            <button
              type="button"
              onClick={() => handleSelectTab("wishlist")}
              className="flex w-full items-center gap-4 py-4 text-left transition-colors active:bg-surface/60"
            >
              <div className="flex shrink-0 items-center gap-2">
                {wishlistedProducts.slice(0, 2).map((prod) => (
                  <img
                    key={prod.id}
                    src={prod.image}
                    srcSet={imageSrcSet(prod.image)}
                    sizes="96px"
                    alt={prod.name[lang]}
                    className="h-14 w-11 rounded-none object-cover bg-paper"
                  />
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <p className="sb-lead font-semibold text-ink">{t("account.tabWishlist")}</p>
                <p className="mt-0.5 truncate sb-body text-muted">
                  {wishlistedProducts.length === 1
                    ? wishlistedProducts[0].line?.[lang] ?? wishlistedProducts[0].name[lang]
                    : lang === "uk"
                      ? `${wishlistedProducts.length} збережених засоби`
                      : `${wishlistedProducts.length} saved formulas`}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.6} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectTab("wishlist")}
              className="flex w-full items-center justify-between py-4 text-left"
            >
              <span className="flex items-center gap-3.5">
                <Heart className="h-5 w-5 text-ink-soft" strokeWidth={1.6} />
                <span className="sb-lead font-medium text-ink">
                  {t("account.tabWishlist")}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 text-muted" strokeWidth={1.6} />
            </button>
          )}

          {/* 3 clean rows below: Мій ритуал, Сертифікати, Особисті дані */}
          {secondaryMobileItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className="flex w-full items-center justify-between py-4 text-left"
            >
              <span className="flex items-center gap-3.5">
                <item.icon className="h-5 w-5 text-ink-soft" strokeWidth={1.6} />
                <span className="sb-lead font-medium text-ink">{item.label}</span>
              </span>
              <span className="flex items-center gap-2.5">
                {typeof item.count === "number" && item.count > 0 && (
                  <span className="sb-body font-semibold text-accent tabular-nums">
                    {item.count}
                  </span>
                )}
                <ChevronRight className="h-5 w-5 text-muted" strokeWidth={1.6} />
              </span>
            </button>
          ))}
        </div>

        {/* Logout bottom-right on standalone mobile */}
        {!embedded && (
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 py-2 sb-body-secondary font-medium text-muted transition-colors hover:text-ink"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.6} />
              <span>{t("auth.logout")}</span>
            </button>
          </div>
        )}
      </div>

      {/* ==================== DESKTOP 2-COLUMN PANEL + MOBILE DETAIL VIEW ==================== */}
      <div
        className={`${
          mobileView === "detail" ? "block" : "hidden lg:grid"
        } lg:grid lg:grid-cols-[210px_1fr] lg:gap-8`}
      >
        {/* Mobile Back Bar (only < lg) */}
        <div className="mb-5 lg:hidden">
          <button
            type="button"
            onClick={handleBackToHub}
            className="inline-flex items-center gap-2 py-1 sb-meta font-semibold tracking-[0.1em] text-muted uppercase transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
            <span>{lang === "uk" ? "До кабінету" : "Back to Account"}</span>
          </button>
        </div>

        {/* Desktop Left Navigation Menu (clean, unboxed, subtle right hairline) */}
        <aside className="hidden border-r border-parchment-line pr-5 lg:block">
          {!embedded && (
            <div className="pb-6">
              <p className="sb-lead font-semibold text-ink">{displayName}</p>
              <p className="mt-0.5 truncate sb-body text-muted">{user.email}</p>
            </div>
          )}

          <nav aria-label={lang === "uk" ? "Розділи кабінету" : "Account sections"} className="space-y-1">
            {menuItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`group flex w-full items-center justify-between border-l-2 py-3 pl-3.5 pr-2 text-left text-[15px] transition-colors ${
                    active
                      ? "border-ink font-semibold text-ink"
                      : "border-transparent font-normal text-muted hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <item.icon
                      className={`h-[18px] w-[18px] ${
                        active ? "text-ink" : "text-muted group-hover:text-ink"
                      }`}
                      strokeWidth={1.6}
                    />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === "number" && item.count > 0 && (
                    <span
                      className={`sb-body tabular-nums ${
                        active ? "font-semibold text-accent" : "text-muted"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Content Viewport */}
        <div className="flex min-w-0 flex-col justify-between">
          {sectionContent}

          {/* Bottom-right Logout on standalone desktop pages (in drawer it lives in the sticky footer) */}
          {!embedded && (
            <div className="mt-14 hidden justify-end border-t border-parchment-line pt-5 lg:flex">
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 sb-body font-medium text-muted transition-colors hover:text-ink"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.6} />
                <span>{t("auth.logout")}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return cabinetInner;
  }

  return (
    <section
      data-header-theme="parchment"
      className="min-h-screen bg-parchment sb-page-top pb-24 pb-safe-nav"
    >
      <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-10">{cabinetInner}</div>
    </section>
  );
}
