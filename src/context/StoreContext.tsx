"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BUNDLES } from "@/data/bundles";
import { I18N, type TranslationKey } from "@/data/i18n";
import { PRODUCTS, type Product } from "@/data/products";
import type { QuizAnswers } from "@/data/quiz";
import { authClient } from "@/lib/auth-client";
import type { Lang } from "@/lib/format";

export type OverlayKind = "menu" | "cart" | "account" | null;
export type AuthProviderKind = "email" | "apple" | "google";

export interface CartItem {
  kind: "product" | "bundle";
  id: string;
  variantIndex: number;
  qty: number;
}

export type DeliveryType = "branch" | "locker" | "courier";

export interface SavedAddress {
  id: string;
  label?: string | null;
  carrier: "nova_poshta" | "ukrposhta" | "courier";
  deliveryType: DeliveryType;
  cityName: string;
  cityRef?: string | null;
  warehouseName: string;
  warehouseRef?: string | null;
  streetAddress?: string | null;
  recipientName: string;
  recipientPhone: string;
  isDefault: boolean;
}

export interface SaveDeliveryAddressInput {
  deliveryType: DeliveryType;
  cityName: string;
  cityRef?: string | null;
  warehouseName?: string;
  warehouseRef?: string | null;
  streetAddress?: string | null;
  makeDefault?: boolean;
}

export interface UserProfile {
  provider: AuthProviderKind;
  firstName?: string;
  lastName?: string;
  name: string;
  email: string;
  phone: string;
  birthday?: string;
  city: string;
  npBranch: string;
  deliveryType?: DeliveryType;
  emailVerified: boolean;
}

export interface GiftCertificate {
  code: string;
  amount: number;
  status: "active" | "used";
  validUntil: string;
  titleUk: string;
  titleEn: string;
}

export interface OrderLineItem {
  productId: string;
  qty: number;
  variantIndex?: number;
}

export interface OrderRecord {
  id: string;
  date: string;
  status: "processing" | "shipped" | "delivered";
  trackingNumber: string;
  city: string;
  branch: string;
  deliveryType?: DeliveryType;
  total: number;
  itemsSummary: string;
  productIds?: string[];
  items?: OrderLineItem[];
}

interface StoreContextValue {
  hydrated: boolean;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;

  // Live catalog
  catalogProducts: Product[];
  resolveProduct: (productId: string) => Product | undefined;

  // Cart
  cartItems: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  promoCode: string | null;
  discountAmount: number;
  cartTotal: number;
  freeShippingThreshold: number;
  addProductToCart: (productId: string, qty?: number, variantIndex?: number) => void;
  addBundleToCart: (bundleId: string) => void;
  addMultipleProductsToCart: (productIds: string[], toastLabel?: string) => void;
  updateCartQty: (kind: "product" | "bundle", id: string, variantIndex: number, delta: number) => void;
  removeCartItem: (kind: "product" | "bundle", id: string, variantIndex: number) => void;
  clearCart: () => void;
  applyPromo: (code: string) => boolean;
  clearPromo: () => void;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  // Saved Skin Quiz
  savedQuiz: QuizAnswers | null;
  saveQuizResult: (answers: QuizAnswers) => void;

  // Auth & Account (Better Auth Email OTP + Google OAuth)
  pendingProvider: AuthProviderKind | null;
  user: UserProfile | null;
  addresses: SavedAddress[];
  orders: OrderRecord[];
  certificates: GiftCertificate[];
  startOAuthLogin: (provider: AuthProviderKind) => void;
  cancelOAuthLogin: () => void;
  completeEmailOnboarding: (data: { name: string; email: string; phone: string }) => void;
  refreshAccountAfterAuth: () => Promise<void>;
  syncAccountFromServer: () => Promise<void>;
  updateProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        "firstName" | "lastName" | "name" | "phone" | "birthday" | "city" | "npBranch" | "deliveryType"
      >
    >
  ) => void;
  updateProfileDelivery: (city: string, npBranch: string, phone: string) => void;
  saveDeliveryAddress: (input: SaveDeliveryAddressInput) => Promise<boolean>;
  setDefaultDeliveryAddress: (addressId: string) => Promise<boolean>;
  activateCertificate: (code: string) => boolean;
  logout: () => void;
  recordOrder: (order: Omit<OrderRecord, "id" | "date" | "status" | "trackingNumber">) => OrderRecord;

  // Overlays & Toast
  activeOverlay: OverlayKind;
  openOverlay: (overlay: Exclude<OverlayKind, null>) => void;
  toggleOverlay: (overlay: Exclude<OverlayKind, null>) => void;
  closeOverlay: () => void;
  consumeOverlayTrigger: () => HTMLElement | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const ToastContext = createContext<string | null>(null);

const STORAGE_KEYS = {
  lang: "sb_atelier_lang",
  cart: "sb_atelier_cart",
  promo: "sb_atelier_promo",
  wishlist: "sb_atelier_wishlist",
  quiz: "sb_atelier_quiz",
  orders: "sb_atelier_orders",
} as const;

const FREE_SHIPPING_THRESHOLD = 2000;

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

function createMergeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `merge-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function StoreProvider({
  children,
  initialCatalog,
}: {
  children: ReactNode;
  initialCatalog?: Product[];
}) {
  const catalogProducts = useMemo(
    () => (initialCatalog && initialCatalog.length > 0 ? initialCatalog : PRODUCTS),
    [initialCatalog]
  );

  const catalogMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of PRODUCTS) map.set(p.id, p);
    for (const p of catalogProducts) map.set(p.id, p);
    return map;
  }, [catalogProducts]);

  const resolveProduct = useCallback(
    (productId: string) => catalogMap.get(productId),
    [catalogMap]
  );

  const [hydrated, setHydrated] = useState(false);
  const [lang, setLangState] = useState<Lang>("uk");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const cartItemsRef = useRef<CartItem[]>(cartItems);
  // Mirror for event handlers that must read the latest cart without re-creating callbacks.
  // Synced after commit (refs must not be written during render).
  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [savedQuiz, setSavedQuiz] = useState<QuizAnswers | null>(null);
  const [pendingProvider, setPendingProvider] = useState<AuthProviderKind | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [certificates, setCertificates] = useState<GiftCertificate[]>([]);
  const [activeOverlay, setActiveOverlay] = useState<OverlayKind>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wishlistRef = useRef<string[]>([]);
  const savedQuizRef = useRef<QuizAnswers | null>(null);

  useEffect(() => {
    wishlistRef.current = wishlist;
  }, [wishlist]);

  useEffect(() => {
    savedQuizRef.current = savedQuiz;
  }, [savedQuiz]);

  // Restore saved language & guest local fallback synchronously before first paint
  useIsomorphicLayoutEffect(() => {
    let targetLang: Lang = "uk";
    try {
      const savedLang = window.localStorage.getItem(STORAGE_KEYS.lang);
      if (savedLang === "en" || savedLang === "uk") {
        targetLang = savedLang;
      }
    } catch {
      // ignore
    }

    if (targetLang !== "uk") {
      setLangState(targetLang);
    } else {
      delete document.documentElement.dataset.langReady;
    }

    const localCart = readJSON<CartItem[]>(STORAGE_KEYS.cart, []);
    const localPromo = readJSON<string | null>(STORAGE_KEYS.promo, null);
    const localWishlist = readJSON<string[]>(STORAGE_KEYS.wishlist, []);
    const localQuiz = readJSON<QuizAnswers | null>(STORAGE_KEYS.quiz, null);

    setCartItems(localCart);
    setPromoCode(localPromo);
    setWishlist(localWishlist);
    setSavedQuiz(localQuiz);
    wishlistRef.current = localWishlist;
    savedQuizRef.current = localQuiz;
    setHydrated(true);
  }, []);

  const hydrateFromServer = useCallback(async (runMerge: boolean) => {
    try {
      const meRes = await fetch("/api/account/me", { credentials: "include" });
      const meData = meRes.ok
        ? ((await meRes.clone().json().catch(() => null)) as { user?: unknown } | null)
        : null;
      if (meData?.user) {
        if (runMerge) {
          const mergeRes = await fetch("/api/account/merge", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              mergeId: createMergeId(),
              wishlist: wishlistRef.current,
              ...(savedQuizRef.current ? { ritualAnswers: savedQuizRef.current } : {}),
            }),
          });
          if (mergeRes.ok) {
            const merged = (await mergeRes.json()) as {
              cart?: { items: CartItem[]; promoCode: string | null };
              wishlist?: string[];
            };
            if (merged.cart) {
              setCartItems(merged.cart.items);
              setPromoCode(merged.cart.promoCode);
            }
            if (merged.wishlist) {
              setWishlist(merged.wishlist);
            }
          }
        }

        const refreshedMe = runMerge
          ? await fetch("/api/account/me", { credentials: "include" })
          : meRes;

        if (refreshedMe.ok) {
          const payload = (await refreshedMe.json()) as {
            user: UserProfile | null;
            addresses?: SavedAddress[];
            wishlist: string[];
            ritual: QuizAnswers | null;
            certificates: GiftCertificate[];
            orders: OrderRecord[];
          };
          setUser(payload.user);
          if (!payload.user) return;
          setAddresses(payload.addresses ?? []);
          setWishlist(payload.wishlist ?? []);
          if (payload.ritual) setSavedQuiz(payload.ritual);
          setCertificates(payload.certificates ?? []);
          setOrders(payload.orders ?? []);
        }

        if (!runMerge) {
          const cartRes = await fetch("/api/cart", { credentials: "include" });
          if (cartRes.ok) {
            const cartData = (await cartRes.json()) as {
              items: CartItem[];
              promoCode: string | null;
            };
            setCartItems(cartData.items ?? []);
            setPromoCode(cartData.promoCode ?? null);
          }
        }
        return;
      }

      // Guest session: hydrate server-backed guest cart if available
      setUser(null);
      const cartRes = await fetch("/api/cart", { credentials: "include" });
      if (cartRes.ok) {
        const cartData = (await cartRes.json()) as {
          items: CartItem[];
          promoCode: string | null;
        };
        if (cartData.items.length > 0 || cartData.promoCode) {
          setCartItems(cartData.items);
          setPromoCode(cartData.promoCode);
        }
      }
    } catch {
      // Backend unreachable (e.g. local preview without Docker DB) — stay on local fallback
    }
  }, []);

  // Initial session & cart hydration (runs idempotent merge if user returned from Google OAuth)
  useEffect(() => {
    if (!hydrated) return;
    void hydrateFromServer(true);
  }, [hydrated, hydrateFromServer]);

  // Reveal body synchronously once committed DOM matches saved language
  useIsomorphicLayoutEffect(() => {
    document.documentElement.lang = lang;
    if (!hydrated) return;
    try {
      const savedLang = window.localStorage.getItem(STORAGE_KEYS.lang);
      if (!savedLang || savedLang === lang) {
        delete document.documentElement.dataset.langReady;
      }
    } catch {
      delete document.documentElement.dataset.langReady;
    }
  }, [lang, hydrated]);

  // Keep language synced across open browser tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.lang && (e.newValue === "en" || e.newValue === "uk")) {
        setLangState(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.cart, cartItems);
  }, [cartItems, hydrated]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.promo, promoCode);
  }, [promoCode, hydrated]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.wishlist, wishlist);
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.quiz, savedQuiz);
  }, [savedQuiz, hydrated]);

  useEffect(() => {
    document.body.style.overflow = activeOverlay ? "hidden" : "";
    if (!activeOverlay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveOverlay(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [activeOverlay]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const setLang = useCallback((next: Lang) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, next);
    } catch {
      // ignore
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
      delete document.documentElement.dataset.langReady;
    }
    setLangState(next);
  }, []);

  const t = useCallback((key: TranslationKey) => I18N[lang][key], [lang]);

  const syncCartAdd = useCallback(
    async (kind: "product" | "bundle", id: string, variantIndex: number, qty: number) => {
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ kind, id, variantIndex, qty }),
        });
        if (res.ok) {
          const data = (await res.json()) as { items: CartItem[]; promoCode: string | null };
          setCartItems(data.items);
          setPromoCode(data.promoCode);
        }
      } catch {
        // optimistic state already applied
      }
    },
    []
  );

  const syncCartSetQty = useCallback(
    async (kind: "product" | "bundle", id: string, variantIndex: number, qty: number) => {
      try {
        const res = await fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ action: "setQty", kind, id, variantIndex, qty }),
        });
        if (res.ok) {
          const data = (await res.json()) as { items: CartItem[]; promoCode: string | null };
          setCartItems(data.items);
          setPromoCode(data.promoCode);
        }
      } catch {
        // optimistic state already applied
      }
    },
    []
  );

  const addProductToCart = useCallback(
    (productId: string, qty = 1, variantIndex = 0) => {
      if (!resolveProduct(productId) || qty < 1) return;
      setCartItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.kind === "product" && i.id === productId && i.variantIndex === variantIndex
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + qty };
          return next;
        }
        return [...prev, { kind: "product", id: productId, variantIndex, qty }];
      });
      showToast(I18N[lang]["common.added"]);
      void syncCartAdd("product", productId, variantIndex, qty);
    },
    [lang, resolveProduct, showToast, syncCartAdd]
  );

  const addBundleToCart = useCallback(
    (bundleId: string) => {
      if (!BUNDLES.some((b) => b.id === bundleId)) return;
      setCartItems((prev) => {
        const idx = prev.findIndex((i) => i.kind === "bundle" && i.id === bundleId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
          return next;
        }
        return [...prev, { kind: "bundle", id: bundleId, variantIndex: 0, qty: 1 }];
      });
      showToast(I18N[lang]["common.addedSet"]);
      void syncCartAdd("bundle", bundleId, 0, 1);
    },
    [lang, showToast, syncCartAdd]
  );

  const addMultipleProductsToCart = useCallback(
    (productIds: string[], toastLabel?: string) => {
      setCartItems((prev) => {
        const next = [...prev];
        for (const pid of productIds) {
          if (!resolveProduct(pid)) continue;
          const idx = next.findIndex(
            (i) => i.kind === "product" && i.id === pid && i.variantIndex === 0
          );
          if (idx >= 0) {
            next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
          } else {
            next.push({ kind: "product", id: pid, variantIndex: 0, qty: 1 });
          }
        }
        return next;
      });
      showToast(toastLabel ?? I18N[lang]["common.addedSet"]);
      void (async () => {
        for (const pid of productIds) {
          if (resolveProduct(pid)) {
            await syncCartAdd("product", pid, 0, 1);
          }
        }
      })();
    },
    [lang, resolveProduct, showToast, syncCartAdd]
  );

  const updateCartQty = useCallback(
    (kind: "product" | "bundle", id: string, variantIndex: number, delta: number) => {
      const current = cartItemsRef.current.find(
        (item) => item.kind === kind && item.id === id && item.variantIndex === variantIndex
      );
      if (!current) return;
      const nextQty = Math.max(0, current.qty + delta);
      setCartItems((prev) =>
        prev
          .map((item) =>
            item.kind === kind && item.id === id && item.variantIndex === variantIndex
              ? { ...item, qty: nextQty }
              : item
          )
          .filter((item) => item.qty > 0)
      );
      void syncCartSetQty(kind, id, variantIndex, nextQty);
    },
    [syncCartSetQty]
  );

  const removeCartItem = useCallback(
    (kind: "product" | "bundle", id: string, variantIndex: number) => {
      setCartItems((prev) =>
        prev.filter(
          (item) => !(item.kind === kind && item.id === id && item.variantIndex === variantIndex)
        )
      );
      void syncCartSetQty(kind, id, variantIndex, 0);
    },
    [syncCartSetQty]
  );

  const clearCart = useCallback(() => {
    setCartItems([]);
    setPromoCode(null);
    void fetch("/api/cart", { method: "DELETE", credentials: "include" }).catch(() => {});
  }, []);

  const applyPromo = useCallback(
    (raw: string): boolean => {
      const normalized = raw.trim().toUpperCase();
      if (normalized === "SOPHIE10" || normalized === "ATELIER10") {
        setPromoCode(normalized);
        showToast(I18N[lang]["cart.promoApplied"]);
        void fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ action: "applyPromo", code: normalized }),
        }).catch(() => {});
        return true;
      }
      showToast(I18N[lang]["cart.promoInvalid"]);
      return false;
    },
    [lang, showToast]
  );

  const clearPromo = useCallback(() => {
    setPromoCode(null);
    void fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ action: "clearPromo" }),
    }).catch(() => {});
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!user) {
        return;
      }
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(
          exists
            ? I18N[lang]["common.removedFromWishlist"]
            : I18N[lang]["common.savedToWishlist"]
        );
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
      void fetch("/api/account/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ productId }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { wishlist?: string[] } | null) => {
          if (data?.wishlist) setWishlist(data.wishlist);
        })
        .catch(() => {});
    },
    [lang, showToast, user]
  );

  const isWishlisted = useCallback(
    (productId: string) => Boolean(user) && wishlist.includes(productId),
    [user, wishlist]
  );

  const saveQuizResult = useCallback(
    (answers: QuizAnswers) => {
      setSavedQuiz(answers);
      showToast(
        lang === "uk"
          ? "Ваш персональний ритуал збережено в кабінеті"
          : "Your personal ritual has been saved to Account"
      );
      void fetch("/api/account/ritual", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ quizVersion: "v1", answers }),
      }).catch(() => {});
    },
    [lang, showToast]
  );

  const startOAuthLogin = useCallback((provider: AuthProviderKind) => {
    setPendingProvider(provider);
  }, []);

  const cancelOAuthLogin = useCallback(() => {
    setPendingProvider(null);
  }, []);

  const completeEmailOnboarding = useCallback(
    (data: { name: string; email: string; phone: string }) => {
      setPendingProvider(null);
      setUser((prev) =>
        prev
          ? { ...prev, name: data.name.trim() || prev.name, phone: data.phone.trim() }
          : null
      );
    },
    []
  );

  const refreshAccountAfterAuth = useCallback(async () => {
    await hydrateFromServer(true);
    showToast(
      lang === "uk"
        ? "Вітаємо у кабінеті Atelier!"
        : "Welcome back to Atelier!"
    );
  }, [hydrateFromServer, lang, showToast]);

  const syncAccountFromServer = useCallback(async () => {
    await hydrateFromServer(false);
  }, [hydrateFromServer]);

  const updateProfile = useCallback(
    (
      patch: Partial<
        Pick<
          UserProfile,
          "firstName" | "lastName" | "name" | "phone" | "birthday" | "city" | "npBranch" | "deliveryType"
        >
      >
    ) => {
      setUser((prev) => {
        if (!prev) return prev;
        const nextFirst = patch.firstName !== undefined ? patch.firstName : prev.firstName ?? "";
        const nextLast = patch.lastName !== undefined ? patch.lastName : prev.lastName ?? "";
        const nextName =
          patch.firstName !== undefined || patch.lastName !== undefined
            ? [nextFirst, nextLast].filter(Boolean).join(" ")
            : patch.name !== undefined
              ? patch.name
              : prev.name;
        return { ...prev, ...patch, firstName: nextFirst, lastName: nextLast, name: nextName };
      });
      showToast(lang === "uk" ? "Особисті дані збережено" : "Personal details saved");
      void fetch("/api/account/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(patch),
      }).catch(() => {});
    },
    [lang, showToast]
  );

  const updateProfileDelivery = useCallback(
    (city: string, npBranch: string, phone: string) => {
      setUser((prev) => (prev ? { ...prev, city, npBranch, phone } : prev));
      showToast(lang === "uk" ? "Дані доставки збережено" : "Delivery details saved");
      void fetch("/api/account/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ city, npBranch, phone }),
      }).catch(() => {});
    },
    [lang, showToast]
  );

  const syncUserFromDefaultAddress = useCallback((nextAddresses: SavedAddress[]) => {
    const def = nextAddresses.find((a) => a.isDefault) ?? nextAddresses[0];
    if (!def) return;
    setUser((prev) =>
      prev
        ? {
            ...prev,
            city: def.cityName,
            npBranch:
              def.deliveryType === "courier"
                ? def.streetAddress ?? ""
                : def.warehouseName,
            deliveryType: def.deliveryType,
          }
        : prev
    );
  }, []);

  const saveDeliveryAddress = useCallback(
    async (input: SaveDeliveryAddressInput): Promise<boolean> => {
      const existing = addresses.find((a) => a.deliveryType === input.deliveryType);
      const isCourier = input.deliveryType === "courier";
      const payload = {
        carrier: isCourier ? "courier" : "nova_poshta",
        deliveryType: input.deliveryType,
        cityName: input.cityName.trim(),
        cityRef: input.cityRef ?? null,
        warehouseName: isCourier ? "" : (input.warehouseName ?? "").trim(),
        warehouseRef: input.warehouseRef ?? null,
        streetAddress: isCourier ? (input.streetAddress ?? "").trim() : null,
        recipientName: user?.name ?? "",
        recipientPhone: user?.phone ?? "",
        isDefault: Boolean(input.makeDefault || addresses.length === 0 || existing?.isDefault),
      };

      try {
        const res = await fetch("/api/account/addresses", {
          method: existing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(existing ? { id: existing.id, ...payload } : payload),
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          showToast(
            err.error ||
              (lang === "uk" ? "Не вдалося зберегти адресу" : "Could not save address")
          );
          return false;
        }
        const data = (await res.json()) as { address: SavedAddress };
        const saved = data.address;
        setAddresses((prev) => {
          const withoutCurrent = prev.filter((a) => a.id !== saved.id);
          const normalized = saved.isDefault
            ? withoutCurrent.map((a) => ({ ...a, isDefault: false }))
            : withoutCurrent;
          const next = saved.isDefault ? [saved, ...normalized] : [...normalized, saved];
          syncUserFromDefaultAddress(next);
          return next;
        });
        showToast(lang === "uk" ? "Дані доставки збережено" : "Delivery details saved");
        return true;
      } catch {
        showToast(lang === "uk" ? "Помилка збереження адреси" : "Failed to save address");
        return false;
      }
    },
    [addresses, lang, showToast, syncUserFromDefaultAddress, user]
  );

  const setDefaultDeliveryAddress = useCallback(
    async (addressId: string): Promise<boolean> => {
      try {
        const res = await fetch("/api/account/addresses", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ id: addressId, isDefault: true }),
        });
        if (!res.ok) return false;
        setAddresses((prev) => {
          const next = prev
            .map((a) => ({ ...a, isDefault: a.id === addressId }))
            .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
          syncUserFromDefaultAddress(next);
          return next;
        });
        showToast(
          lang === "uk" ? "Основний спосіб доставки оновлено" : "Default delivery updated"
        );
        return true;
      } catch {
        return false;
      }
    },
    [lang, showToast, syncUserFromDefaultAddress]
  );

  const activateCertificate = useCallback(
    (raw: string): boolean => {
      const code = raw.trim().toUpperCase();
      if (!code) return false;
      void fetch("/api/account/certificates/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code }),
      })
        .then(async (res) => {
          if (!res.ok) {
            showToast(
              lang === "uk"
                ? "Сертифікат не знайдено або вже використано"
                : "Certificate not found or already used"
            );
            return;
          }
          const data = (await res.json()) as {
            alreadyOwned?: boolean;
            certificate?: GiftCertificate;
          };
          if (data.certificate) {
            setCertificates((prev) => {
              if (prev.some((c) => c.code === data.certificate!.code)) return prev;
              return [data.certificate!, ...prev];
            });
            showToast(
              data.alreadyOwned
                ? lang === "uk"
                  ? "Цей сертифікат уже додано до вашого кабінету"
                  : "This certificate is already in your account"
                : lang === "uk"
                  ? `Сертифікат ${code} активовано`
                  : `Certificate ${code} activated`
            );
          }
        })
        .catch(() => {
          showToast(
            lang === "uk"
              ? "Помилка перевірки сертифіката"
              : "Could not verify certificate"
          );
        });
      return true;
    },
    [lang, showToast]
  );

  const logout = useCallback(() => {
    setUser(null);
    setPendingProvider(null);
    setAddresses([]);
    setOrders([]);
    setCertificates([]);
    setWishlist([]);
    setSavedQuiz(null);
    setCartItems([]);
    setPromoCode(null);
    wishlistRef.current = [];
    savedQuizRef.current = null;
    try {
      window.localStorage.removeItem(STORAGE_KEYS.wishlist);
      window.localStorage.removeItem(STORAGE_KEYS.quiz);
      window.localStorage.removeItem(STORAGE_KEYS.cart);
      window.localStorage.removeItem(STORAGE_KEYS.promo);
      window.localStorage.removeItem(STORAGE_KEYS.orders);
      window.sessionStorage.removeItem("sb_checkout_draft");
    } catch {
      // ignore storage errors
    }
    showToast(lang === "uk" ? "Ви вийшли з кабінету" : "Signed out");
    void authClient.signOut().catch(() => {});
  }, [lang, showToast]);

  const recordOrder = useCallback(
    (order: Omit<OrderRecord, "id" | "date" | "status" | "trackingNumber">): OrderRecord => {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, "0");
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const yyyy = now.getFullYear();
      const suffix = String(Math.floor(1000 + Math.random() * 9000));
      const created: OrderRecord = {
        ...order,
        id: `SB-${yyyy}-${suffix}`,
        date: `${dd}.${mm}.${yyyy}`,
        status: "processing",
        trackingNumber: `20 4510 ${suffix} 1024`,
      };
      setOrders((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const overlayTriggerRef = useRef<HTMLElement | null>(null);

  const captureOverlayTrigger = useCallback(() => {
    if (
      typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
    ) {
      overlayTriggerRef.current = document.activeElement;
    }
  }, []);

  const openOverlay = useCallback(
    (o: Exclude<OverlayKind, null>) => {
      captureOverlayTrigger();
      setActiveOverlay(o);
    },
    [captureOverlayTrigger]
  );
  const toggleOverlay = useCallback(
    (o: Exclude<OverlayKind, null>) => {
      setActiveOverlay((c) => {
        if (c === o) return null;
        captureOverlayTrigger();
        return o;
      });
    },
    [captureOverlayTrigger]
  );
  const consumeOverlayTrigger = useCallback(() => {
    const el = overlayTriggerRef.current;
    overlayTriggerRef.current = null;
    return el;
  }, []);
  const closeOverlay = useCallback(() => setActiveOverlay(null), []);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.qty, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      if (item.kind === "bundle") {
        const b = BUNDLES.find((x) => x.id === item.id);
        return sum + (b ? b.bundlePrice * item.qty : 0);
      }
      const p = resolveProduct(item.id);
      if (!p) return sum;
      const v = p.variants[item.variantIndex] ?? p.variants[0];
      return sum + (v ? v.price : p.price) * item.qty;
    }, 0);
  }, [cartItems, resolveProduct]);

  const discountAmount = useMemo(
    () => (promoCode ? Math.round(cartSubtotal * 0.1) : 0),
    [cartSubtotal, promoCode]
  );

  const cartTotal = Math.max(0, cartSubtotal - discountAmount);

  const value = useMemo<StoreContextValue>(
    () => ({
      hydrated,
      lang,
      setLang,
      t,
      catalogProducts,
      resolveProduct,
      cartItems,
      cartCount,
      cartSubtotal,
      promoCode,
      discountAmount,
      cartTotal,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      addProductToCart,
      addBundleToCart,
      addMultipleProductsToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      applyPromo,
      clearPromo,
      wishlist,
      toggleWishlist,
      isWishlisted,
      savedQuiz,
      saveQuizResult,
      pendingProvider,
      user,
      addresses,
      orders,
      certificates,
      startOAuthLogin,
      cancelOAuthLogin,
      completeEmailOnboarding,
      refreshAccountAfterAuth,
      syncAccountFromServer,
      updateProfile,
      updateProfileDelivery,
      saveDeliveryAddress,
      setDefaultDeliveryAddress,
      activateCertificate,
      logout,
      recordOrder,
      activeOverlay,
      openOverlay,
      toggleOverlay,
      closeOverlay,
      consumeOverlayTrigger,
      showToast,
    }),
    [
      hydrated,
      lang,
      setLang,
      t,
      catalogProducts,
      resolveProduct,
      cartItems,
      cartCount,
      cartSubtotal,
      promoCode,
      discountAmount,
      cartTotal,
      addProductToCart,
      addBundleToCart,
      addMultipleProductsToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      applyPromo,
      clearPromo,
      wishlist,
      toggleWishlist,
      isWishlisted,
      savedQuiz,
      saveQuizResult,
      pendingProvider,
      user,
      addresses,
      orders,
      certificates,
      startOAuthLogin,
      cancelOAuthLogin,
      completeEmailOnboarding,
      refreshAccountAfterAuth,
      syncAccountFromServer,
      updateProfile,
      updateProfileDelivery,
      saveDeliveryAddress,
      setDefaultDeliveryAddress,
      activateCertificate,
      logout,
      recordOrder,
      activeOverlay,
      openOverlay,
      toggleOverlay,
      closeOverlay,
      consumeOverlayTrigger,
      showToast,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      <ToastContext.Provider value={toastMessage}>
        {children}
      </ToastContext.Provider>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export function useToastMessage(): string | null {
  return useContext(ToastContext);
}
