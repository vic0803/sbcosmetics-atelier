"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Grid2x2,
  Grip,
  Home,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import { Badge, Button, IconButton } from "@/components/ui";
import {
  getCategoryLabel,
  getRitualPairings,
  type Product,
  type ProductSpecRow,
  type SkinType,
} from "@/data/products";
import type { TranslationKey } from "@/data/i18n";
import { ProductCard } from "./ProductCard";
import { Price } from "./Price";
import { WishlistButton } from "./WishlistButton";
import { useStore } from "@/context/StoreContext";
import {
  CurtainReveal,
  LUXURY_EASE,
  MastheadRule,
} from "@/components/MotionPrimitives";
import { getScrollBehavior } from "@/lib/motion";
import { imageSrcSet } from "@/lib/responsive-image";

const SKIN_TYPE_KEYS: Record<SkinType, TranslationKey> = {
  dry: "pdp.skin.dry",
  combo: "pdp.skin.combo",
  oily: "pdp.skin.oily",
  sensitive: "pdp.skin.sensitive",
  all: "pdp.skin.all",
};

const AM_PM_KEYS: Record<Product["amPm"], TranslationKey> = {
  "am-pm": "pdp.amPm.am-pm",
  am: "pdp.amPm.am",
  pm: "pdp.amPm.pm",
};

const DEFAULT_FREE_FROM = {
  uk: [
    "Без сульфатів (SLS / SLES)",
    "Без силіконів",
    "Без парабенів",
    "Без синтетичних барвників і віддушок",
  ],
  en: [
    "Sulfate-free (no SLS / SLES)",
    "Silicone-free",
    "Paraben-free",
    "No synthetic dyes or fragrances",
  ],
};

export function ProductDetailClient({ product }: { product: Product }) {
  const {
    hydrated,
    lang,
    t,
    cartCount,
    addProductToCart,
    openOverlay,
    catalogProducts,
  } = useStore();

  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [openMobileSection, setOpenMobileSection] = useState<string>("benefits");
  const [mobileDockMode, setMobileDockMode] = useState<"buy" | "nav">("buy");

  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const galleryStickyRef = useRef<HTMLDivElement>(null);
  const leadStickyRef = useRef<HTMLDivElement>(null);
  const dragStartXRef = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(Number.NEGATIVE_INFINITY);
  const [galleryHeight, setGalleryHeight] = useState<number>(620);
  const [canStickLeft, setCanStickLeft] = useState<boolean>(false);

  useEffect(() => {
    if (!hydrated) return;
    const nextTitle = `${product.name[lang]} — Sophie Bilynska Cosmetics`;
    document.title = nextTitle;
    const raf = window.requestAnimationFrame(() => {
      document.title = nextTitle;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [hydrated, lang, product.name]);

  useEffect(() => {
    const galleryEl = galleryStickyRef.current;
    const leadEl = leadStickyRef.current;
    if (!galleryEl) return;

    const update = () => {
      const gH = galleryEl.getBoundingClientRect().height;
      const lH = leadEl ? leadEl.getBoundingClientRect().height : 0;
      if (gH > 0) {
        setGalleryHeight(Math.round(gH));
        // Enable 3-phase sticky left column only when gallery + under-gallery story fit comfortably in viewport
        setCanStickLeft(112 + gH + lH + 24 <= window.innerHeight);
      }
    };

    update();
    let roRaf = 0;
    const scheduleUpdate = () => {
      if (roRaf) return;
      roRaf = window.requestAnimationFrame(() => {
        roRaf = 0;
        update();
      });
    };
    const ro = new ResizeObserver(scheduleUpdate);
    ro.observe(galleryEl);
    if (leadEl) ro.observe(leadEl);
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      if (roRaf) window.cancelAnimationFrame(roRaf);
      ro.disconnect();
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  const variant = product.variants[selectedVariantIndex] ?? product.variants[0];
  const unitPrice = variant?.price ?? product.price;
  const lineTotal = unitPrice * qty;

  const pairings = getRitualPairings(product).map(
    (p) => catalogProducts.find((c) => c.id === p.id) ?? p
  );

  const skinTypeSummary = product.skinTypes
    .filter((st, idx, arr) =>
      arr.length > 1 && st === "all" ? false : arr.indexOf(st) === idx
    )
    .map((st) => t(SKIN_TYPE_KEYS[st]))
    .join(" · ");

  const specs: ProductSpecRow[] = product.specs ?? [
    {
      label: { uk: "Тип шкіри", en: "Skin Type" },
      value: { uk: skinTypeSummary, en: skinTypeSummary },
    },
    {
      label: { uk: "Час ритуалу", en: "Ritual Time" },
      value: {
        uk: t(AM_PM_KEYS[product.amPm]),
        en: t(AM_PM_KEYS[product.amPm]),
      },
    },
    {
      label: { uk: "Текстура", en: "Texture" },
      value: product.texture,
    },
  ];

  const freeFrom = product.freeFrom ?? DEFAULT_FREE_FROM;
  const usageSteps = product.usageSteps ?? {
    uk: [product.usage.uk],
    en: [product.usage.en],
  };
  const ingredientsList = product.inci
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const galleryImages =
    product.gallery.length > 0 ? product.gallery : [product.image];
  const galleryCount = galleryImages.length;

  const selectImage = (nextIdx: number, dir?: 1 | -1) => {
    if (galleryCount <= 1) return;
    const wrapped = (nextIdx + galleryCount) % galleryCount;
    if (wrapped === activeImage) return;
    setSlideDirection(dir ?? (wrapped > activeImage ? 1 : -1));
    setActiveImage(wrapped);
    if (mobileTrackRef.current) {
      mobileTrackRef.current.scrollTo({
        left: wrapped * mobileTrackRef.current.clientWidth,
        behavior: getScrollBehavior(),
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const delta = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(delta) >= 36) {
      if (delta < 0) {
        selectImage(activeImage + 1, 1);
      } else {
        selectImage(activeImage - 1, -1);
      }
    }
  };

  const handleGalleryWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) {
      return;
    }
    // Event timestamp (ms, monotonic) instead of Date.now() keeps the handler pure
    const now = e.timeStamp;
    if (now - wheelLockRef.current < 340) return;
    wheelLockRef.current = now;
    if (e.deltaX > 0) {
      selectImage(activeImage + 1, 1);
    } else {
      selectImage(activeImage - 1, -1);
    }
  };

  const handleMobileGalleryScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || track.clientWidth === 0) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    if (idx !== activeImage && idx >= 0 && idx < galleryCount) {
      setActiveImage(idx);
    }
  };

  const handleAdd = () => {
    addProductToCart(product.id, qty, selectedVariantIndex);
    openOverlay("cart");
  };

  const badgeLabel =
    product.badge === "bestseller"
      ? lang === "uk"
        ? "Хіт"
        : "Hit"
      : "New";

  const activesGridClass =
    product.actives.length >= 6
      ? "sm:grid-cols-2 lg:grid-cols-4"
      : product.actives.length === 4
        ? "sm:grid-cols-2 lg:grid-cols-4"
        : product.actives.length === 3
          ? "sm:grid-cols-3"
          : "sm:grid-cols-2";

  return (
    <div
      data-header-theme="parchment"
      className="bg-parchment sb-page-top-breadcrumb pb-7 lg:pb-20"
    >
      <div className="sb-container">
        {/* Breadcrumb Strip (strictly single-line on mobile) */}
        <motion.div
          initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
          animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
          transition={{ duration: 0.85, ease: LUXURY_EASE }}
          className="flex items-center justify-between gap-4 pb-2.5 sm:pb-3.5"
        >
          <nav
            aria-label={lang === "uk" ? "Навігаційний ланцюжок" : "Breadcrumb"}
            className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden sb-meta font-medium tracking-[0.11em] text-muted uppercase sm:gap-2 sm:tracking-[0.13em]"
          >
            <Link
              href="/"
              className="shrink-0 whitespace-nowrap py-2 transition-colors hover:text-ink"
            >
              Sophie Bilynska
            </Link>
            <span className="shrink-0 text-line-strong">/</span>
            <Link
              href="/catalog"
              className="shrink-0 whitespace-nowrap py-2 transition-colors hover:text-ink"
            >
              {t("nav.catalog")}
            </Link>
            <span className="shrink-0 text-line-strong">/</span>
            <Link
              href={`/catalog?category=${product.category}`}
              className="shrink-0 whitespace-nowrap py-2 transition-colors hover:text-ink"
            >
              {getCategoryLabel(product.category, lang)}
            </Link>
            <span className="shrink-0 text-line-strong">/</span>
            <span className="min-w-0 truncate text-ink">
              {product.line ? product.line[lang] : product.name[lang]}
            </span>
          </nav>
        </motion.div>
        <MastheadRule delay={0.04} />

        {/* 2-COLUMN EDITORIAL SPLIT: Left Gallery + Under-Gallery Story (3-phase sticky on tall/4K screens, natural scroll on laptops) + Right Scrollable Column */}
        <div className="mt-3.5 grid gap-4 sm:mt-8 sm:gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-12 xl:gap-16">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-6 lg:flex lg:flex-col">
            <motion.div
              ref={galleryStickyRef}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.06, ease: LUXURY_EASE }}
              className={
                canStickLeft
                  ? "lg:sticky lg:top-28 lg:z-20 lg:bg-parchment lg:pb-4 before:pointer-events-none before:absolute before:inset-x-0 before:-top-7 before:h-7 before:bg-parchment"
                  : "lg:pb-4"
              }
            >
              {/* Mobile Swipeable Gallery (< lg) */}
              <div className="relative lg:hidden">
                <div
                  ref={mobileTrackRef}
                  tabIndex={0}
                  aria-label={lang === "uk" ? "Галерея фото товару" : "Product photo gallery"}
                  onScroll={handleMobileGalleryScroll}
                  className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto bg-surface-soft"
                >
                  {galleryImages.map((src, idx) => (
                    <div
                      key={`${src}-${idx}`}
                      className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-surface-soft sm:aspect-[3/4]"
                    >
                      <img
                        src={src}
                        srcSet={imageSrcSet(src)}
                        sizes="(min-width: 1024px) 36vw, 92vw"
                        alt={
                          idx === 0
                            ? product.name[lang]
                            : `${product.name[lang]} — ${idx + 1}`
                        }
                        fetchPriority={idx === 0 ? "high" : undefined}
                        loading={idx === 0 ? "eager" : "lazy"}
                        decoding={idx === 0 ? "sync" : "async"}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>

                {product.badge && (
                  <Badge
                    variant={product.badge === "bestseller" ? "hit" : "new"}
                    className="pointer-events-none absolute top-4 left-4"
                  >
                    {badgeLabel}
                  </Badge>
                )}

                {galleryCount > 1 && (
                  <div className="mt-2 flex items-center justify-center gap-2">
                    {galleryImages.map((src, idx) => (
                      <button
                        key={`${src}-bar-${idx}`}
                        type="button"
                        onClick={() => selectImage(idx)}
                        aria-label={`${product.name[lang]} — ${idx + 1}`}
                        className="group flex min-h-[44px] max-w-14 flex-1 items-center py-3"
                      >
                        <span
                          className={`block h-[2px] w-full transition-colors duration-[var(--motion-medium)] ${
                            activeImage === idx
                              ? "bg-accent"
                              : "bg-line-strong group-hover:bg-ink/50"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Desktop Gallery (lg+) — always 100% height-aligned flush with main photo (0 empty gap for 2–6 photos; 6-slot flush scroll rail for 7+) */}
              <div className="hidden lg:block">
                <div className="flex items-stretch gap-3">
                  {galleryCount > 1 && (
                    <div
                      className={`relative shrink-0 ${
                        galleryCount <= 3
                          ? "w-[92px] xl:w-[104px]"
                          : galleryCount <= 5
                            ? "w-[80px] xl:w-[88px]"
                            : "w-[74px] xl:w-[82px]"
                      }`}
                    >
                      {galleryCount <= 6 ? (
                        <div
                          className="grid h-full w-full gap-2.5"
                          style={{
                            gridTemplateRows: `repeat(${galleryCount}, minmax(0, 1fr))`,
                          }}
                        >
                          {galleryImages.map((src, idx) => {
                            const isCurrent = activeImage === idx;
                            return (
                              <button
                                key={`${src}-thumb-${idx}`}
                                type="button"
                                onClick={() => selectImage(idx)}
                                aria-label={`${product.name[lang]} — ${idx + 1}`}
                                aria-current={isCurrent ? "true" : undefined}
                                className={`relative h-full w-full overflow-hidden border transition-all duration-[var(--motion-medium)] ${
                                  isCurrent
                                    ? "border-accent ring-1 ring-accent"
                                    : "border-parchment-line opacity-65 hover:border-ink/40 hover:opacity-100"
                                }`}
                              >
                                <img
                                  src={src}
                                  srcSet={imageSrcSet(src)}
                                  sizes="120px"
                                  alt=""
                                  draggable={false}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="no-scrollbar absolute inset-0 flex flex-col gap-2.5 overflow-y-auto">
                          {galleryImages.map((src, idx) => {
                            const isCurrent = activeImage === idx;
                            return (
                              <button
                                key={`${src}-thumb-${idx}`}
                                type="button"
                                onClick={() => selectImage(idx)}
                                aria-label={`${product.name[lang]} — ${idx + 1}`}
                                aria-current={isCurrent ? "true" : undefined}
                                style={{ height: "calc((100% - 50px) / 6)" }}
                                className={`relative w-full shrink-0 overflow-hidden border transition-all duration-[var(--motion-medium)] ${
                                  isCurrent
                                    ? "border-accent ring-1 ring-accent"
                                    : "border-parchment-line opacity-65 hover:border-ink/40 hover:opacity-100"
                                }`}
                              >
                                <img
                                  src={src}
                                  srcSet={imageSrcSet(src)}
                                  sizes="120px"
                                  alt=""
                                  draggable={false}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={() => {
                      dragStartXRef.current = null;
                    }}
                    onWheel={handleGalleryWheel}
                    className={`relative aspect-[4/5] min-w-0 flex-1 overflow-hidden bg-surface-soft select-none ${
                      galleryCount > 1
                        ? "cursor-grab active:cursor-grabbing"
                        : ""
                    }`}
                  >
                    <AnimatePresence
                      initial={false}
                      mode="popLayout"
                      custom={slideDirection}
                    >
                      <motion.img
                        key={galleryImages[activeImage]}
                        src={galleryImages[activeImage]}
                        srcSet={imageSrcSet(galleryImages[activeImage])}
                        sizes="(min-width: 1024px) 36vw, 92vw"
                        alt={product.name[lang]}
                        fetchPriority={activeImage === 0 ? "high" : undefined}
                        draggable={false}
                        custom={slideDirection}
                        initial={{
                          x: slideDirection > 0 ? "10%" : "-10%",
                          opacity: 0,
                        }}
                        animate={{ x: "0%", opacity: 1 }}
                        exit={{
                          x: slideDirection > 0 ? "-10%" : "10%",
                          opacity: 0,
                        }}
                        transition={{ duration: 0.42, ease: LUXURY_EASE }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </AnimatePresence>

                    {product.badge && (
                      <Badge
                        variant={product.badge === "bestseller" ? "hit" : "new"}
                        className="pointer-events-none absolute top-5 left-5 z-10"
                      >
                        {badgeLabel}
                      </Badge>
                    )}
                  </div>
                </div>

                {galleryCount > 1 && (
                  <div className="mt-4 flex items-center justify-between gap-4 pt-1">
                    <div className="flex items-center gap-2.5">
                      <IconButton
                        variant="ghost"
                        size="sm"
                        icon={ArrowLeft}
                        iconStrokeWidth={1.75}
                        onClick={() => selectImage(activeImage - 1, -1)}
                        aria-label={
                          lang === "uk" ? "Попереднє фото" : "Previous image"
                        }
                      />

                      <div className="flex items-center gap-1.5">
                        {galleryImages.map((src, idx) => {
                          const isCurrent = activeImage === idx;
                          return (
                            <button
                              key={`${src}-dash-${idx}`}
                              type="button"
                              onClick={() => selectImage(idx)}
                              aria-label={`${product.name[lang]} — ${idx + 1}`}
                              className="flex min-h-[24px] min-w-[24px] items-center justify-center py-2"
                            >
                              <span
                                className={`block h-[2px] transition-all duration-[var(--motion-medium)] ${
                                  isCurrent
                                    ? "w-7 bg-accent"
                                    : "w-3.5 bg-line-strong hover:bg-ink/50"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>

                      <IconButton
                        variant="ghost"
                        size="sm"
                        icon={ArrowRight}
                        iconStrokeWidth={1.75}
                        onClick={() => selectImage(activeImage + 1, 1)}
                        aria-label={
                          lang === "uk" ? "Наступне фото" : "Next image"
                        }
                      />
                    </div>

                    <span className="sb-label font-medium tracking-[0.16em] text-muted tabular-nums">
                      {String(activeImage + 1).padStart(2, "0")} /{" "}
                      {String(galleryCount).padStart(2, "0")}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Desktop Under-Gallery Editorial Lead + Free-From Purity + Story */}
            <div className="relative z-10 hidden lg:block lg:flex-1">
              <div
                ref={leadStickyRef}
                className={
                  canStickLeft
                    ? "lg:sticky border-t border-parchment-line pt-5"
                    : "border-t border-parchment-line pt-5"
                }
                style={
                  canStickLeft
                    ? { top: `calc(7rem + ${galleryHeight}px)` }
                    : undefined
                }
              >
                <p className="sb-label font-semibold tracking-[0.18em] text-accent uppercase">
                  {lang === "uk" ? "Про засіб" : "About Formula"}
                </p>
                <p className="mt-2.5 sb-body text-ink-soft">
                  {product.shortTagline[lang]}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 bg-paper/70 px-4 py-3.5">
                  {freeFrom[lang].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 sb-label font-medium text-ink-soft"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 bg-accent" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                {product.story && (
                  <p className="mt-4 text-(length:--sb-font-body) leading-relaxed text-muted">
                    {product.story[lang]}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (Unified Scrollable Product Story) */}
          <div className="lg:col-span-6 lg:pt-1">
            {/* 1. Title + Wishlist Heart */}
            <div className="flex items-start justify-between gap-4">
              <h1 className="sb-section-title-compact font-bold text-ink uppercase">
                <CurtainReveal delay={0.08}>
                  {product.line ? product.line[lang] : product.name[lang]}
                </CurtainReveal>
              </h1>
              <WishlistButton
                productId={product.id}
                className="btn-tactile -mr-1.5 mt-0.5 flex shrink-0 items-center justify-center transition-colors"
                iconClassName="h-6 w-6"
                strokeWidth={1.6}
                activeClassName="text-accent"
                inactiveClassName="text-ink/75 hover:text-accent"
              />
            </div>

            {/* 2. Purpose Subtitle */}
            <p className="mt-2 text-(length:--sb-font-lead) font-medium leading-snug text-ink-soft">
              {product.productType[lang]}
            </p>

            {/* 3. Weight / Volume Line */}
            {variant && (
              <p className="mt-3 sb-label font-semibold tracking-[0.14em] text-muted uppercase tabular-nums">
                {/(г|g)$/i.test(variant.label[lang].trim())
                  ? lang === "uk"
                    ? "Вага"
                    : "Weight"
                  : lang === "uk"
                    ? "Обʼєм"
                    : "Volume"}
                : <span className="text-ink">{variant.label[lang]}</span>
              </p>
            )}

            {/* Variant Selector (only when >1 variant exists) */}
            {product.variants.length > 1 && (
              <div className="mt-5">
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v, idx) => {
                    const active = idx === selectedVariantIndex;
                    return (
                      <button
                        key={`${v.label.uk}-${idx}`}
                        type="button"
                        onClick={() => setSelectedVariantIndex(idx)}
                        aria-pressed={active}
                        className={`btn-tactile min-h-[44px] border px-4 py-2.5 sb-label font-medium tracking-[0.06em] transition-colors ${
                          active
                            ? "border-ink bg-ink text-pearl hover:border-aqua hover:bg-aqua hover:text-ink"
                            : "border-line bg-surface text-ink hover:border-aqua hover:bg-aqua hover:text-ink"
                        }`}
                      >
                        <span>{v.label[lang]}</span>
                        <span className="ml-2 opacity-75 tabular-nums">
                          <Price value={v.price} lang={lang} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Desktop Sticky Buy Bar: aligns pixel-for-pixel with left gallery (top-28), seamless bg-parchment */}
            <div className="mt-6 hidden lg:sticky lg:top-28 lg:z-20 lg:block lg:bg-parchment lg:pb-4 before:pointer-events-none before:absolute before:inset-x-0 before:-top-7 before:h-7 before:bg-parchment">
              <div className="flex items-center gap-3 border-b border-parchment-line pb-4">
                <div className="inline-flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label={lang === "uk" ? "Зменшити кількість" : "Decrease quantity"}
                    className="flex h-11 w-8 items-center justify-center text-ink/70 transition-colors hover:text-ink"
                  >
                    <Minus className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <span className="w-7 text-center sb-lead font-semibold text-ink tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label={lang === "uk" ? "Збільшити кількість" : "Increase quantity"}
                    className="flex h-11 w-8 items-center justify-center text-ink/70 transition-colors hover:text-ink"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>

                <div className="w-[128px] shrink-0 overflow-hidden text-center">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={`${selectedVariantIndex}-${qty}`}
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -10, opacity: 0 }}
                      transition={{ duration: 0.24, ease: LUXURY_EASE }}
                      className="block font-display text-(length:--sb-font-subsection-title) leading-none font-bold tracking-[-0.015em] text-ink tabular-nums whitespace-nowrap"
                    >
                      <Price value={lineTotal} lang={lang} />
                    </motion.span>
                  </AnimatePresence>
                </div>

                <Button
                  variant="accent"
                  size="md"
                  iconRight={BoutiqueBagIcon}
                  onClick={handleAdd}
                  className="min-w-0 flex-1"
                >
                  {lang === "uk" ? "Додати у кошик" : "Add to Bag"}
                </Button>
              </div>
            </div>

            {/* 4. What It Does — Desktop Open List (on Mobile lives as first open accordion below) */}
            <div className="mt-8 hidden lg:block">
              <p className="sb-label font-semibold tracking-[0.18em] text-accent uppercase">
                {lang === "uk" ? "Дія та переваги" : "Benefits & Action"}
              </p>
              <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {product.benefits[lang].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-(length:--sb-font-body) leading-snug text-ink"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      strokeWidth={1.9}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 5. Key Specs (Desktop open; on Mobile lives in the collapsible accordion below) */}
            <div className="mt-9 hidden lg:block">
              <p className="sb-label font-semibold tracking-[0.18em] text-accent uppercase">
                {lang === "uk" ? "Основні характеристики" : "Specifications"}
              </p>
              <dl className="mt-3 divide-y divide-parchment-line/80 sb-body">
                {specs.map((row) => (
                  <div
                    key={row.label.en}
                    className="grid grid-cols-12 items-baseline gap-3 py-3"
                  >
                    <dt className="col-span-4 sb-label font-semibold tracking-[0.12em] text-muted uppercase">
                      {row.label[lang]}
                    </dt>
                    <dd className="col-span-8 sb-body-secondary text-ink">{row.value[lang]}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* 6. Usage + Full Composition (Open on Desktop; crisp accordions on Mobile) */}
            <div className="mt-10 hidden space-y-9 lg:block">
              <div>
                <p className="sb-label font-semibold tracking-[0.18em] text-accent uppercase">
                  {t("pdp.usage")}
                </p>
                <ol className="mt-4 space-y-3 text-(length:--sb-font-body) leading-relaxed text-ink-soft">
                  {usageSteps[lang].map((step, idx) => (
                    <li key={step} className="flex items-start gap-3">
                      {usageSteps[lang].length > 1 && (
                        <span className="mt-0.5 sb-label font-semibold tracking-[0.14em] text-accent tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      )}
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <p className="sb-label font-semibold tracking-[0.18em] text-accent uppercase">
                  {t("pdp.inci")}
                </p>
                <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 font-mono sb-label text-muted">
                  {ingredientsList.map((ing) => (
                    <li key={ing} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 bg-line-strong" />
                      <span>{ing}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Mobile Accordions: 4 clean unnumbered sections (< lg), "Що він робить" open by default, ChevronDown/Up */}
            <div className="mt-6 divide-y divide-parchment-line border-t border-parchment-line lg:hidden">
              {[
                {
                  key: "benefits",
                  title: lang === "uk" ? "Дія та переваги" : "Benefits & Action",
                  content: (
                    <div className="space-y-4">
                      <p className="text-(length:--sb-font-body) leading-relaxed text-ink-soft">
                        {product.shortTagline[lang]}
                      </p>
                      <ul className="space-y-2.5">
                        {product.benefits[lang].map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-(length:--sb-font-body) leading-snug text-ink"
                          >
                            <Check
                              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                              strokeWidth={1.9}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="grid grid-cols-1 gap-2 bg-paper/70 p-4 sm:grid-cols-2">
                        {freeFrom[lang].map((item) => (
                          <div
                            key={item}
                            className="flex items-center gap-2 sb-label font-medium text-ink-soft"
                          >
                            <span className="h-1.5 w-1.5 shrink-0 bg-accent" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                      {product.story && (
                        <p className="text-(length:--sb-font-body) leading-relaxed text-muted">
                          {product.story[lang]}
                        </p>
                      )}
                    </div>
                  ),
                },
                {
                  key: "usage",
                  title: lang === "uk" ? "Спосіб застосування" : "How to Use",
                  content: (
                    <ol className="space-y-3 text-(length:--sb-font-body) leading-relaxed text-ink-soft">
                      {usageSteps[lang].map((step, idx) => (
                        <li key={step} className="flex items-start gap-3">
                          {usageSteps[lang].length > 1 && (
                            <span className="mt-0.5 sb-meta font-semibold tracking-[0.14em] text-accent tabular-nums">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                          )}
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  ),
                },
                {
                  key: "specs",
                  title:
                    lang === "uk"
                      ? "Основні характеристики"
                      : "Specifications",
                  content: (
                    <dl className="divide-y divide-parchment-line/70 sb-body">
                      {specs.map((row) => (
                        <div
                          key={row.label.en}
                          className="grid grid-cols-12 items-baseline gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <dt className="col-span-5 sb-label font-semibold tracking-[0.1em] text-muted uppercase">
                            {row.label[lang]}
                          </dt>
                          <dd className="col-span-7 sb-body-secondary text-ink">
                            {row.value[lang]}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ),
                },
                {
                  key: "inci",
                  title: lang === "uk" ? "Склад" : "Ingredients (INCI)",
                  content: (
                    <ul className="grid grid-cols-1 gap-y-1.5 font-mono sb-label text-muted sm:grid-cols-2 sm:gap-x-4">
                      {ingredientsList.map((ing) => (
                        <li key={ing} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 bg-line-strong" />
                          <span>{ing}</span>
                        </li>
                      ))}
                    </ul>
                  ),
                },
              ].map((sec) => {
                const isOpen = openMobileSection === sec.key;
                return (
                  <div key={sec.key}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMobileSection(isOpen ? "" : sec.key)
                      }
                      aria-expanded={isOpen}
                      className="flex min-h-[52px] w-full items-center justify-between py-3.5 text-left sb-body-secondary font-semibold tracking-[0.13em] text-ink uppercase transition-colors hover:text-accent"
                    >
                      <span>{sec.title}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-[var(--motion-medium)] ease-[var(--ease-out)] ${
                          isOpen ? "rotate-180 text-accent" : "text-muted"
                        }`}
                        strokeWidth={1.75}
                      />
                    </button>
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-[var(--motion-medium)] ease-[var(--ease-out)] ${
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="pb-4">{sec.content}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* DARK ARCHITECTURAL BAND: Active Ingredients */}
      <section data-theme="dark" className="mt-8 bg-ink sb-section-standard text-pearl lg:mt-20">
        <div className="sb-container">
          <p className="inline-flex items-center gap-2.5 sb-label font-semibold tracking-[0.18em] text-aqua uppercase">
            <span className="h-[1.5px] w-6 bg-aqua" />
            <span>{lang === "uk" ? "Формула" : "Formula"}</span>
          </p>
          <h2 className="mt-2.5 sb-section-title-compact font-bold text-pearl uppercase">
            {lang === "uk"
              ? "Активні компоненти та їх дія"
              : "Active Ingredients & Action"}
          </h2>

          <div
            className={`mt-7 grid grid-cols-1 gap-x-8 gap-y-7 lg:mt-10 lg:gap-y-9 ${activesGridClass}`}
          >
            {product.actives.map((act, idx) => (
              <div
                key={act.id}
                className="flex flex-col border-l border-pearl/20 pl-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="sb-label font-semibold tracking-[0.16em] text-aqua uppercase">
                    {act.role[lang]}
                  </span>
                  <span className="sb-label font-medium tracking-[0.14em] text-[var(--sb-text-muted)] tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-(length:--sb-font-lead) leading-snug font-bold text-pearl sm:text-(length:--sb-font-card-title)">
                  {act.name[lang]}
                </h3>
                <p className="mt-2 text-(length:--sb-font-body) leading-relaxed text-pearl/75">
                  {act.note[lang]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Complete the Ritual Pairings */}
      {pairings.length > 0 && (
        <section className="sb-container mt-8 lg:mt-20">
          <p className="eyebrow inline-flex items-center gap-2.5 text-ink/75">
            <span className="h-[1.5px] w-6 bg-accent" />
            <span>{t("pdp.pairSub")}</span>
          </p>
          <h2 className="mt-2.5 sb-section-title-compact font-bold text-ink uppercase">
            {t("pdp.pairTitle")}
          </h2>

          <div className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 sm:hidden">
            {pairings.map((p, idx) => (
              <div
                key={p.id}
                className="w-[76vw] max-w-[300px] shrink-0 snap-start"
              >
                <ProductCard
                  product={p}
                  layout="editorial"
                  density="compact"
                  showTypeAtRest
                  wholeCardLink
                  heightClassName="aspect-[4/5]"
                  index={idx}
                />
              </div>
            ))}
          </div>

          <div className="mt-8 hidden gap-5 sm:grid sm:grid-cols-2 lg:mt-10 lg:grid-cols-3 lg:gap-6">
            {pairings.map((p, idx) => (
              <ProductCard
                key={p.id}
                product={p}
                layout="editorial"
                showTypeAtRest
                wholeCardLink
                heightClassName="aspect-[4/5]"
                index={idx}
              />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Floating Split Dock (flush at bottom, matching MobileBottomBar 60px geometry) */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] lg:hidden"
        role="region"
        aria-label={
          lang === "uk"
            ? "Панель покупки та навігації"
            : "Buy and navigation bar"
        }
      >
        <div className="pointer-events-auto mx-auto flex max-w-[440px] items-center justify-between gap-2">
          {/* LEFT BLOCK: Full Buy Bar -> glides to compact 2-line Add to Cart */}
          <div
            className={`relative h-[60px] shrink-0 overflow-hidden rounded-none border shadow-(--sb-shadow-bar) backdrop-blur-xl transition-[width,background-color,border-color] duration-[360ms] ease-[var(--ease-out)] ${
              mobileDockMode === "buy"
                ? "w-[calc(100%-68px)] border-line-strong/80 bg-surface/95"
                : "w-[88px] border-aqua bg-aqua"
            }`}
          >
            <div
              aria-hidden={mobileDockMode !== "buy"}
              className={`absolute inset-0 flex items-center justify-between gap-1.5 px-2 transition-opacity duration-[var(--motion-fast)] ${
                mobileDockMode === "buy"
                  ? "opacity-100 delay-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <div className="hidden shrink-0 items-center min-[400px]:inline-flex">
                <button
                  type="button"
                  tabIndex={mobileDockMode === "buy" ? 0 : -1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label={
                    lang === "uk" ? "Зменшити кількість" : "Decrease quantity"
                  }
                  className="flex h-11 w-9 items-center justify-center text-ink/75 transition-colors hover:text-ink"
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <span className="w-6 text-center sb-body font-semibold text-ink tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  tabIndex={mobileDockMode === "buy" ? 0 : -1}
                  onClick={() => setQty((q) => q + 1)}
                  aria-label={
                    lang === "uk" ? "Збільшити кількість" : "Increase quantity"
                  }
                  className="flex h-11 w-9 items-center justify-center text-ink/75 transition-colors hover:text-ink"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="w-[82px] shrink-0 text-center">
                {product.variants.length > 1 && variant && (
                  <p className="truncate text-(length:--sb-font-micro) font-semibold tracking-[0.1em] text-muted uppercase">
                    {variant.label[lang]}
                  </p>
                )}
                <p className="font-display text-(length:--sb-font-product-price) leading-none font-bold text-ink tabular-nums whitespace-nowrap">
                  <Price value={lineTotal} lang={lang} />
                </p>
              </div>

              <button
                type="button"
                tabIndex={mobileDockMode === "buy" ? 0 : -1}
                onClick={handleAdd}
                className="btn-tactile flex h-[44px] min-w-0 flex-1 items-center justify-center bg-aqua px-2.5 text-center sb-button-text font-bold tracking-[0.06em] text-ink uppercase hover:bg-ink hover:text-pearl"
              >
                <span className="truncate">{lang === "uk" ? "У кошик" : "Add to Bag"}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              aria-hidden={mobileDockMode !== "nav"}
              tabIndex={mobileDockMode === "nav" ? 0 : -1}
              className={`absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-0.5 px-1.5 text-center leading-tight font-bold tracking-[0.04em] text-ink uppercase transition-opacity duration-[var(--motion-fast)] ${
                mobileDockMode === "nav"
                  ? "opacity-100 delay-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <span className="sb-meta">
                {lang === "uk" ? "Додати" : "Add to"}
              </span>
              <span className="sb-meta">
                {lang === "uk" ? "у кошик" : "bag"}
                {qty > 1 ? ` ×${qty}` : ""}
              </span>
            </button>
          </div>

          {/* RIGHT BLOCK: 60px "Ще" Toggle -> glides open to Home + Catalog + Cart + Close */}
          <div
            className={`relative h-[60px] shrink-0 overflow-hidden rounded-none border border-line-strong/80 bg-surface/95 shadow-(--sb-shadow-bar) backdrop-blur-xl transition-[width] duration-[360ms] ease-[var(--ease-out)] ${
              mobileDockMode === "buy" ? "w-[60px]" : "w-[calc(100%-96px)]"
            }`}
          >
            <button
              type="button"
              onClick={() => setMobileDockMode("nav")}
              aria-label={
                lang === "uk" ? "Ще: відкрити навігацію" : "More: open navigation"
              }
              aria-expanded={mobileDockMode !== "buy"}
              aria-hidden={mobileDockMode !== "buy"}
              tabIndex={mobileDockMode === "buy" ? 0 : -1}
              className={`absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-1 text-[12px] font-semibold tracking-[0.01em] text-ink uppercase transition-opacity duration-[var(--motion-fast)] hover:text-accent ${
                mobileDockMode === "buy"
                  ? "opacity-100 delay-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <Grip className="h-[19px] w-[19px]" strokeWidth={1.65} />
              <span className="leading-none">
                {lang === "uk" ? "Ще" : "More"}
              </span>
            </button>

            <div
              aria-hidden={mobileDockMode !== "nav"}
              className={`absolute inset-0 grid grid-cols-[1fr_1fr_1fr_38px] items-center transition-opacity duration-[var(--motion-fast)] ${
                mobileDockMode === "nav"
                  ? "opacity-100 delay-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <Link
                href="/"
                tabIndex={mobileDockMode === "nav" ? 0 : -1}
                className="flex h-full flex-col items-center justify-center gap-1 px-0.5 sb-meta font-semibold tracking-[0.01em] text-muted uppercase transition-colors hover:text-ink"
              >
                <Home className="h-[18px] w-[18px]" strokeWidth={1.65} />
                <span className="truncate leading-none">
                  {lang === "uk" ? "Головна" : "Home"}
                </span>
              </Link>

              <Link
                href="/catalog"
                tabIndex={mobileDockMode === "nav" ? 0 : -1}
                className="flex h-full flex-col items-center justify-center gap-1 px-0.5 sb-meta font-semibold tracking-[0.01em] text-muted uppercase transition-colors hover:text-ink"
              >
                <Grid2x2 className="h-[18px] w-[18px]" strokeWidth={1.65} />
                <span className="truncate leading-none">
                  {lang === "uk" ? "Каталог" : "Catalog"}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => openOverlay("cart")}
                tabIndex={mobileDockMode === "nav" ? 0 : -1}
                className="relative flex h-full flex-col items-center justify-center gap-1 px-0.5 sb-meta font-semibold tracking-[0.01em] text-muted uppercase transition-colors hover:text-ink"
              >
                <span className="relative inline-flex">
                  <BoutiqueBagIcon
                    className="h-[18px] w-[18px]"
                    strokeWidth={1.65}
                  />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-none bg-aqua px-1 text-(length:--sb-font-micro) leading-none font-bold text-ink tabular-nums">
                      {cartCount}
                    </span>
                  )}
                </span>
                <span className="truncate leading-none">
                  {lang === "uk" ? "Кошик" : "Bag"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMobileDockMode("buy")}
                aria-label={
                  lang === "uk" ? "Закрити навігацію" : "Close navigation"
                }
                tabIndex={mobileDockMode === "nav" ? 0 : -1}
                className="flex h-full items-center justify-center border-l border-line/70 text-ink/75 transition-colors hover:text-accent"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
