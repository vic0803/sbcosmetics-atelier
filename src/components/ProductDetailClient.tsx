"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CurtainReveal,
  LUXURY_EASE,
  MastheadRule,
} from "@/components/MotionPrimitives";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";
import type { TranslationKey } from "@/data/i18n";
import {
  getCategoryLabel,
  getRitualPairings,
  type Product,
  type SkinType,
} from "@/data/products";
import { assetPath } from "@/lib/assets";
import { Price } from "./Price";

const ATELIER_GALLERY_COMPANIONS = [
  "/assets/editorial/atelier-vessels.jpg",
  "/assets/editorial/journal-actives.jpg",
  "/assets/editorial/atelier-compounding.jpg",
  "/assets/editorial/campaign-atelier.jpg",
];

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

export function ProductDetailClient({ product }: { product: Product }) {
  const {
    lang,
    t,
    addProductToCart,
    toggleWishlist,
    isWishlisted,
    openOverlay,
  } = useStore();

  const [activeImage, setActiveImage] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [openMobileDetail, setOpenMobileDetail] = useState<string>("usage");
  const [footerVisible, setFooterVisible] = useState(false);

  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const dragStartXRef = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);

  // Build a balanced 4-frame gallery (product photos first, complemented with matching atelier textures if < 4)
  const galleryImages = useMemo(() => {
    const base = Array.from(new Set(product.gallery.filter(Boolean)));
    const result = [...base];
    for (const companion of ATELIER_GALLERY_COMPANIONS) {
      if (result.length >= 4) break;
      const resolved = assetPath(companion);
      if (!result.includes(resolved)) {
        result.push(resolved);
      }
    }
    return result;
  }, [product.gallery]);

  const galleryCount = galleryImages.length;
  const variant =
    product.variants[selectedVariantIndex] ?? product.variants[0];
  const unitPrice = variant ? variant.price : product.price;
  const lineTotal = unitPrice * qty;
  const liked = isWishlisted(product.id);
  const pairings = getRitualPairings(product);
  const showStickyBar = !footerVisible;

  const specificSkinTypes = product.skinTypes.filter((s) => s !== "all");
  const skinTypeSummary =
    specificSkinTypes.length > 0
      ? specificSkinTypes.map((s) => t(SKIN_TYPE_KEYS[s])).join(", ")
      : t("pdp.skin.all");

  // Keep mobile sticky buy bar visible across PDP and hide smoothly when footer enters viewport
  useEffect(() => {
    const footerEl = document.querySelector("footer");
    if (!footerEl) return;

    const footerObs = new IntersectionObserver(
      ([entry]) => {
        setFooterVisible(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    footerObs.observe(footerEl);

    return () => {
      footerObs.disconnect();
    };
  }, []);

  const selectImage = useCallback(
    (idx: number, explicitDir?: 1 | -1) => {
      const clamped = (idx + galleryCount) % galleryCount;
      setSlideDir(explicitDir ?? (idx >= activeImage ? 1 : -1));
      setActiveImage(clamped);
      const track = mobileTrackRef.current;
      if (track) {
        track.scrollTo({
          left: clamped * track.clientWidth,
          behavior: "smooth",
        });
      }
    },
    [activeImage, galleryCount]
  );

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
    // Only capture deliberate horizontal trackpad swipes so vertical page scroll is never hijacked
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) {
      return;
    }
    const now = Date.now();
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

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const badgeLabel =
    product.badge === "bestseller"
      ? lang === "uk"
        ? "Хіт"
        : "Hit"
      : "New";

  const activesGridClass =
    product.actives.length === 2
      ? "sm:grid-cols-2"
      : product.actives.length === 3
        ? "sm:grid-cols-3"
        : "sm:grid-cols-2 lg:grid-cols-4";

  const detailPanels = [
    {
      key: "usage",
      num: "01",
      title: t("pdp.usage"),
      content: (
        <p className="text-sm leading-relaxed text-ink-soft">
          {product.usage[lang]}
        </p>
      ),
    },
    {
      key: "inci",
      num: "02",
      title: t("pdp.inci"),
      content: (
        <p className="font-mono text-xs leading-relaxed text-muted">
          {product.inci}
        </p>
      ),
    },
    {
      key: "delivery",
      num: "03",
      title: t("pdp.delivery"),
      content: (
        <p className="text-sm leading-relaxed text-ink-soft">
          {t("pdp.deliveryText")}
        </p>
      ),
    },
  ] as const;

  return (
    <div
      data-header-theme="parchment"
      className="bg-parchment pt-[112px] pb-36 lg:pt-[128px] lg:pb-24"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Top Editorial Breadcrumb Strip */}
        <motion.div
          initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
          animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
          transition={{ duration: 0.85, ease: LUXURY_EASE }}
          className="flex flex-wrap items-center justify-between gap-4 pb-3.5"
        >
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[11px] font-medium tracking-[0.14em] text-muted uppercase"
          >
            <Link href="/" className="transition-colors hover:text-ink">
              Sophie Bilynska
            </Link>
            <span className="text-line-strong">/</span>
            <Link href="/catalog" className="transition-colors hover:text-ink">
              {t("nav.catalog")}
            </Link>
            <span className="text-line-strong">/</span>
            <Link
              href={`/catalog?category=${product.category}`}
              className="transition-colors hover:text-ink"
            >
              {getCategoryLabel(product.category, lang)}
            </Link>
            <span className="text-line-strong">/</span>
            <span className="text-ink">
              {product.line ? product.line[lang] : product.name[lang]}
            </span>
          </nav>
        </motion.div>
        <MastheadRule delay={0.04} />

        {/* Main Editorial Split (compact vertical cadence so the next chapter peeks in below the fold) */}
        <div className="mt-6 grid gap-8 sm:mt-8 lg:grid-cols-12 lg:items-start lg:gap-10 xl:gap-12">
          {/* Left: Dominant Editorial Gallery */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.06, ease: LUXURY_EASE }}
            className="lg:col-span-6 xl:col-span-5"
          >
            <div className="lg:sticky lg:top-28">
              {/* Mobile Swipeable Gallery (< lg) */}
              <div className="relative lg:hidden">
                <div
                  ref={mobileTrackRef}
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
                        alt={
                          idx === 0
                            ? product.name[lang]
                            : `${product.name[lang]} — ${idx + 1}`
                        }
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>

                {product.badge && (
                  <span className="pointer-events-none absolute top-4 left-4 border-l-2 border-accent bg-ink/90 px-3 py-1.5 text-[11px] leading-none font-bold tracking-[0.16em] text-accent uppercase">
                    {badgeLabel}
                  </span>
                )}

                {galleryCount > 1 && (
                  <div className="mt-3 flex items-center justify-center gap-2">
                    {galleryImages.map((src, idx) => (
                      <button
                        key={`${src}-bar-${idx}`}
                        type="button"
                        onClick={() => selectImage(idx)}
                        aria-label={`${product.name[lang]} — ${idx + 1}`}
                        className="group flex max-w-14 flex-1 items-center py-2"
                      >
                        <span
                          className={`block h-[2px] w-full transition-colors duration-300 ${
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

              {/* Desktop Gallery (lg+): Left Equal-Height Vertical Thumb Rail + Drag/Swipe Hero Stage + Signature Nav Bar */}
              <div className="hidden lg:block">
                <div className="flex items-stretch gap-3">
                  {/* Left Vertical Thumbnail Column (equal height tiles matching main image height) */}
                  {galleryCount > 1 && (
                    <div
                      className="grid w-[72px] shrink-0 gap-2.5 xl:w-[78px]"
                      style={{
                        gridTemplateRows: `repeat(${galleryCount}, minmax(0, 1fr))`,
                      }}
                    >
                      {galleryImages.map((src, idx) => {
                        const isCurrent = activeImage === idx;
                        return (
                          <button
                            key={`${src}-${idx}`}
                            type="button"
                            onClick={() => selectImage(idx)}
                            aria-label={`${product.name[lang]} — ${idx + 1}`}
                            aria-current={isCurrent ? "true" : undefined}
                            className={`group relative overflow-hidden rounded-none border bg-surface-soft transition-all duration-300 ${
                              isCurrent
                                ? "border-[#7CCBE0] opacity-100"
                                : "border-line opacity-50 hover:border-line-strong hover:opacity-90"
                            }`}
                          >
                            {isCurrent && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[2.5px] bg-[#7CCBE0]"
                              />
                            )}
                            <img
                              src={src}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Main Drag-to-Slide Hero Stage (zero floating arrows on the photo) */}
                  <div
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={() => {
                      dragStartXRef.current = null;
                    }}
                    onWheel={handleGalleryWheel}
                    className="group relative aspect-[4/5] max-h-[62svh] min-w-0 flex-1 cursor-grab overflow-hidden rounded-none border border-line bg-surface-soft select-none active:cursor-grabbing"
                  >
                    <AnimatePresence mode="wait" initial={false} custom={slideDir}>
                      <motion.img
                        key={`${galleryImages[activeImage] ?? product.image}-${activeImage}`}
                        src={galleryImages[activeImage] ?? product.image}
                        alt={product.name[lang]}
                        fetchPriority={activeImage === 0 ? "high" : "auto"}
                        draggable={false}
                        initial={{ opacity: 0, x: slideDir * 28, scale: 1.02 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: slideDir * -24 }}
                        transition={{ duration: 0.34, ease: LUXURY_EASE }}
                        className="h-full w-full object-cover"
                      />
                    </AnimatePresence>

                    {product.badge && (
                      <span className="pointer-events-none absolute top-4 left-4 border-l-2 border-accent bg-ink/90 px-3.5 py-1.5 text-[11px] leading-none font-bold tracking-[0.16em] text-accent uppercase">
                        {badgeLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Signature Architectural Navigation Bar underneath (matches /quiz carousel controls) */}
                {galleryCount > 1 && (
                  <div className="mt-4 flex items-center justify-between gap-4 pl-[84px] xl:pl-[90px]">
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => selectImage(activeImage - 1, -1)}
                        aria-label={lang === "uk" ? "Попереднє фото" : "Previous image"}
                        className="btn-tactile flex h-8 w-8 items-center justify-center text-ink/75 transition-colors hover:text-accent"
                      >
                        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                      </button>

                      <div className="flex items-center gap-2">
                        {galleryImages.map((src, idx) => {
                          const isCurrent = activeImage === idx;
                          return (
                            <button
                              key={`${src}-dash-${idx}`}
                              type="button"
                              onClick={() => selectImage(idx)}
                              aria-label={`${product.name[lang]} — ${idx + 1}`}
                              className="flex h-6 items-center py-2"
                            >
                              <span
                                className={`block h-[2px] rounded-none transition-all duration-300 ${
                                  isCurrent
                                    ? "w-8 bg-accent"
                                    : "w-4 bg-line-strong hover:bg-ink/50"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => selectImage(activeImage + 1, 1)}
                        aria-label={lang === "uk" ? "Наступне фото" : "Next image"}
                        className="btn-tactile flex h-8 w-8 items-center justify-center text-ink/75 transition-colors hover:text-accent"
                      >
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>

                    <span className="text-[11px] font-medium tracking-[0.16em] text-muted tabular-nums">
                      {String(activeImage + 1).padStart(2, "0")} /{" "}
                      {String(galleryCount).padStart(2, "0")}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Center: Clean Editorial Info, Ledger & Direct Benefits */}
          <div className="lg:col-span-6 lg:pt-0.5 xl:col-span-4">
            {/* Category Eyebrow (replaces the old ritual step label) */}
            <motion.p
              initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
              animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
              transition={{ duration: 0.85, ease: LUXURY_EASE }}
              className="eyebrow inline-flex items-center gap-2.5 text-accent"
            >
              <span className="h-[1.5px] w-5 bg-accent" />
              <span>{getCategoryLabel(product.category, lang)}</span>
            </motion.p>

            {/* Title + Bare Wishlist Heart */}
            <div className="mt-2.5 flex items-start justify-between gap-4">
              <h1 className="font-display text-3xl leading-[1.02] font-bold tracking-[-0.02em] text-ink uppercase sm:text-4xl lg:text-[44px]">
                <CurtainReveal delay={0.08}>
                  {product.line ? product.line[lang] : product.name[lang]}
                </CurtainReveal>
              </h1>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={
                  liked
                    ? t("common.removedFromWishlist")
                    : t("common.savedToWishlist")
                }
                aria-pressed={liked}
                className={`btn-tactile -mr-1.5 mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center transition-colors ${
                  liked ? "text-accent" : "text-ink/75 hover:text-accent"
                }`}
              >
                <Heart
                  className="h-6 w-6"
                  strokeWidth={1.6}
                  fill={liked ? "currentColor" : "none"}
                />
              </button>
            </div>

            {/* Clean Subtitle (Product Type + Volume) */}
            <p className="mt-1.5 text-base font-medium text-ink-soft sm:text-lg">
              {product.productType[lang]}
              {variant ? (
                <span className="font-normal text-muted">
                  {" "}
                  · {variant.label[lang]}
                </span>
              ) : null}
            </p>

            {/* Rating + Texture */}
            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted sm:text-[13px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                {product.rating.toFixed(2)}
                <span className="font-normal text-muted">
                  ({product.reviews} {t("pdp.reviewsLabel")})
                </span>
              </span>
              <span className="text-line-strong">·</span>
              <span>{product.texture[lang]}</span>
            </div>

            {/* Short Sensory Tagline */}
            <p className="mt-4 text-sm leading-relaxed text-ink-soft/85 sm:text-[15px]">
              {product.shortTagline[lang]}
            </p>

            {/* Variant / Volume Selector */}
            {product.variants.length > 1 && (
              <div className="mt-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
                  {lang === "uk" ? "Обʼєм" : "Volume"}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.variants.map((v, idx) => {
                    const active = idx === selectedVariantIndex;
                    return (
                      <button
                        key={`${v.label.uk}-${idx}`}
                        type="button"
                        onClick={() => setSelectedVariantIndex(idx)}
                        aria-pressed={active}
                        className={`btn-tactile rounded-none border px-3.5 py-2 text-xs font-medium tracking-[0.06em] transition-colors ${
                          active
                            ? "border-ink bg-ink text-pearl hover:border-[#7CCBE0] hover:bg-[#7CCBE0] hover:text-ink"
                            : "border-line bg-surface text-ink hover:border-[#7CCBE0] hover:bg-[#7CCBE0] hover:text-ink"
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

            {/* Tablet/Laptop Buy Controls (lg only; mobile uses sticky bar, xl+ uses dedicated right column) */}
            <div className="mt-6 hidden border-t border-parchment-line pt-5 lg:block xl:hidden">
              <div className="flex items-center justify-between gap-4">
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-9 w-9 items-center justify-center text-ink/70 transition-colors hover:text-ink"
                  >
                    <Minus className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <span className="min-w-7 text-center text-lg font-medium text-ink tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="flex h-9 w-9 items-center justify-center text-ink/70 transition-colors hover:text-ink"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>

                <span className="font-display text-[34px] leading-none font-bold tracking-[-0.015em] text-ink tabular-nums">
                  <Price value={lineTotal} lang={lang} />
                </span>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="btn-tactile mt-4 flex min-h-[54px] w-full items-center justify-center gap-3 rounded-none bg-[#7CCBE0] px-7 py-4 text-sm font-bold tracking-[0.12em] text-ink uppercase hover:bg-ink hover:text-pearl"
              >
                <span>{t("common.addToCart")}</span>
                <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            </div>

            {/* Aesop-Style Borderless Ledger */}
            <dl className="mt-6 divide-y divide-parchment-line border-y border-parchment-line text-sm">
              <div className="grid grid-cols-12 items-baseline gap-3 py-3">
                <dt className="col-span-5 text-[11px] font-semibold tracking-[0.15em] text-muted uppercase">
                  {t("pdp.skinTypeLabel")}
                </dt>
                <dd className="col-span-7 text-ink">{skinTypeSummary}</dd>
              </div>
              <div className="grid grid-cols-12 items-baseline gap-3 py-3">
                <dt className="col-span-5 text-[11px] font-semibold tracking-[0.15em] text-muted uppercase">
                  {t("pdp.timeLabel")}
                </dt>
                <dd className="col-span-7 text-ink">
                  {t(AM_PM_KEYS[product.amPm])}
                </dd>
              </div>
              <div className="grid grid-cols-12 items-baseline gap-3 py-3">
                <dt className="col-span-5 text-[11px] font-semibold tracking-[0.15em] text-muted uppercase">
                  {lang === "uk" ? "Виробництво" : "Origin"}
                </dt>
                <dd className="col-span-7 text-ink">{t("pdp.trustBatch")}</dd>
              </div>
            </dl>

            {/* Open Key Benefits directly visible above the fold */}
            <div className="mt-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">
                {t("pdp.benefits")}
              </p>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
                {product.benefits[lang].map((b) => (
                  <li key={b} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      strokeWidth={2}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right (xl+): Dedicated Sticky Buy Column + Clear Below-the-Fold Section Anchors */}
          <aside className="hidden xl:col-span-3 xl:block">
            <div className="sticky top-28 border-l border-parchment-line pl-8">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">
                  {product.line ? product.line[lang] : product.name[lang]}
                </p>
                {variant && (
                  <span className="text-[11px] font-medium tracking-[0.12em] text-muted uppercase">
                    {variant.label[lang]}
                  </span>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between gap-4 border-t border-parchment-line pt-5">
                <div className="-ml-2 inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-9 w-9 items-center justify-center text-ink/70 transition-colors hover:text-ink"
                  >
                    <Minus className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <span className="min-w-7 text-center text-lg font-medium text-ink tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="flex h-9 w-9 items-center justify-center text-ink/70 transition-colors hover:text-ink"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>

                <div className="relative overflow-hidden">
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={lineTotal}
                      initial={{ y: "100%", opacity: 0.25 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{
                        y: "-100%",
                        opacity: 0.25,
                        position: "absolute",
                        top: 0,
                        right: 0,
                      }}
                      transition={{ duration: 0.42, ease: LUXURY_EASE }}
                      className="block font-display text-3xl leading-none font-bold tracking-[-0.015em] text-ink tabular-nums"
                    >
                      <Price value={lineTotal} lang={lang} />
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="btn-tactile mt-5 flex min-h-[54px] w-full items-center justify-center gap-3 rounded-none bg-[#7CCBE0] px-6 py-4 text-xs font-bold tracking-[0.14em] text-ink uppercase hover:bg-ink hover:text-pearl"
              >
                <span>{t("common.addToCart")}</span>
                <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-pressed={liked}
                className="mt-4 inline-flex items-center gap-2 text-xs font-medium tracking-[0.08em] text-muted transition-colors hover:text-ink"
              >
                <Heart
                  className={`h-4 w-4 ${liked ? "text-accent" : ""}`}
                  strokeWidth={1.7}
                  fill={liked ? "currentColor" : "none"}
                />
                <span>
                  {liked
                    ? t("common.savedToWishlist")
                    : t("common.save")}
                </span>
              </button>

              {/* Editorial In-Page Index — signals clearly what lives below the fold */}
              <nav
                aria-label={lang === "uk" ? "Розділи сторінки" : "Page sections"}
                className="mt-7 border-t border-parchment-line pt-5"
              >
                <p className="text-[10px] font-semibold tracking-[0.18em] text-muted uppercase">
                  {lang === "uk" ? "Далі на сторінці" : "Explore Below"}
                </p>
                <ul className="mt-3 space-y-2.5">
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection("pdp-actives")}
                      className="group flex w-full items-center justify-between text-left text-[11px] font-semibold tracking-[0.14em] text-ink/80 uppercase transition-colors hover:text-accent"
                    >
                      <span>{t("pdp.keyActives")}</span>
                      <ArrowDown className="h-3.5 w-3.5 text-muted transition-transform group-hover:translate-y-0.5 group-hover:text-accent" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection("pdp-details")}
                      className="group flex w-full items-center justify-between text-left text-[11px] font-semibold tracking-[0.14em] text-ink/80 uppercase transition-colors hover:text-accent"
                    >
                      <span>
                        {lang === "uk"
                          ? "Застосування, INCI та доставка"
                          : "Usage, INCI & Delivery"}
                      </span>
                      <ArrowDown className="h-3.5 w-3.5 text-muted transition-transform group-hover:translate-y-0.5 group-hover:text-accent" />
                    </button>
                  </li>
                  {pairings.length > 0 && (
                    <li>
                      <button
                        type="button"
                        onClick={() => scrollToSection("pdp-ritual")}
                        className="group flex w-full items-center justify-between text-left text-[11px] font-semibold tracking-[0.14em] text-ink/80 uppercase transition-colors hover:text-accent"
                      >
                        <span>{t("pdp.pairTitle")}</span>
                        <ArrowDown className="h-3.5 w-3.5 text-muted transition-transform group-hover:translate-y-0.5 group-hover:text-accent" />
                      </button>
                    </li>
                  )}
                </ul>
              </nav>
            </div>
          </aside>
        </div>

        {/* Section 2: Open Editorial Band — Key Botanical Actives (tighter top margin so it peeks naturally on desktop) */}
        <section
          id="pdp-actives"
          className="mt-14 scroll-mt-28 border-t border-parchment-line pt-12 lg:mt-16 lg:pt-14"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow inline-flex items-center gap-2.5 text-ink/75">
                <span className="h-[1.5px] w-6 bg-accent" />
                <span>{t("pdp.keyActives")}</span>
              </p>
              <h2 className="mt-2.5 font-display text-2xl leading-[1.06] font-bold tracking-[-0.015em] text-ink uppercase sm:text-3xl lg:text-4xl">
                {product.name[lang]}
              </h2>
            </div>
          </div>

          <div
            className={`mt-8 grid grid-cols-1 gap-x-10 gap-y-8 border-t border-parchment-line pt-8 ${activesGridClass}`}
          >
            {product.actives.map((act, idx) => (
              <div
                key={act.id}
                className="flex flex-col border-l border-parchment-line pl-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-[0.16em] text-accent uppercase">
                    {act.role[lang]}
                  </span>
                  <span className="text-[11px] font-medium tracking-[0.14em] text-muted/70 tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl leading-snug font-bold text-ink">
                  {act.name[lang]}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {act.note[lang]}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Dedicated Editorial Details Band — Usage, Full INCI & Delivery */}
        <section
          id="pdp-details"
          className="mt-16 scroll-mt-28 border-t border-parchment-line pt-12 lg:mt-20 lg:pt-16"
        >
          <p className="eyebrow inline-flex items-center gap-2.5 text-ink/75">
            <span className="h-[1.5px] w-6 bg-accent" />
            <span>
              {lang === "uk"
                ? "Деталі формули та сервісу"
                : "Formula & Atelier Details"}
            </span>
          </p>

          {/* Desktop (lg+): Open 3-column architectural spread */}
          <div className="mt-8 hidden divide-x divide-parchment-line border-y border-parchment-line lg:grid lg:grid-cols-3">
            {detailPanels.map((sec) => (
              <div
                key={sec.key}
                className="py-8 pr-8 pl-8 first:pl-0 last:pr-0"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[11px] font-semibold tracking-[0.18em] text-accent uppercase tabular-nums">
                    {sec.num}
                  </span>
                  <span className="h-px w-4 bg-line-strong" aria-hidden="true" />
                  <h3 className="text-xs font-bold tracking-[0.16em] text-ink uppercase">
                    {sec.title}
                  </h3>
                </div>
                <div className="mt-4">{sec.content}</div>
              </div>
            ))}
          </div>

          {/* Mobile / Tablet (< lg): Clean Hairline Accordions */}
          <div className="mt-6 divide-y divide-parchment-line border-y border-parchment-line lg:hidden">
            {detailPanels.map((sec) => {
              const isOpen = openMobileDetail === sec.key;
              return (
                <div key={sec.key}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMobileDetail(isOpen ? "" : sec.key)
                    }
                    aria-expanded={isOpen}
                    className="flex min-h-[54px] w-full items-center justify-between py-4 text-left text-xs font-semibold tracking-[0.16em] text-ink uppercase transition-colors hover:text-accent"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span className="text-accent tabular-nums">{sec.num}</span>
                      <span>{sec.title}</span>
                    </span>
                    {isOpen ? (
                      <Minus
                        className="h-4 w-4 shrink-0 text-accent"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <Plus
                        className="h-4 w-4 shrink-0 text-muted"
                        strokeWidth={1.75}
                      />
                    )}
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-5">{sec.content}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4: Complete the Ritual Pairings */}
        {pairings.length > 0 && (
          <section
            id="pdp-ritual"
            className="mt-16 scroll-mt-28 border-t border-parchment-line pt-12 lg:mt-20 lg:pt-16"
          >
            <p className="eyebrow inline-flex items-center gap-2.5 text-ink/75">
              <span className="h-[1.5px] w-6 bg-accent" />
              <span>{t("pdp.pairSub")}</span>
            </p>
            <h2 className="mt-2.5 font-display text-2xl leading-[1.04] font-bold tracking-[-0.015em] text-ink uppercase sm:text-3xl lg:text-4xl">
              {t("pdp.pairTitle")}
            </h2>

            {/* Mobile horizontal swipe row (< sm) */}
            <div className="no-scrollbar -mx-4 mt-7 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 sm:hidden">
              {pairings.map((item, idx) => (
                <div
                  key={item.id}
                  className="w-[76vw] max-w-[300px] shrink-0 snap-start"
                >
                  <ProductCard
                    product={item}
                    layout="editorial"
                    density="compact"
                    showTypeAtRest
                    heightClassName="aspect-[4/5]"
                    index={idx}
                  />
                </div>
              ))}
            </div>

            {/* Tablet / Desktop Grid (sm+) */}
            <div className="mt-8 hidden gap-5 sm:grid sm:grid-cols-2 lg:mt-10 lg:grid-cols-3 lg:gap-6">
              {pairings.map((item, idx) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  layout="editorial"
                  density="compact"
                  showTypeAtRest
                  heightClassName="aspect-[3/4]"
                  index={idx}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* PERSISTENT MOBILE STICKY BUY BAR: Borderless Qty + Price above Full-Width CTA */}
      <div
        aria-hidden={!showStickyBar}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-parchment-line bg-parchment/96 px-4 pt-2.5 pb-[calc(0.85rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
          showStickyBar
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-full opacity-0"
        }`}
      >
        <div className="mx-auto max-w-lg space-y-2.5">
          {/* Row 1: Borderless Quantity Stepper (Left) + Live Total Price (Right) */}
          <div className="flex items-center justify-between gap-4">
            <div className="-ml-2 inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                tabIndex={showStickyBar ? 0 : -1}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center text-ink/70 transition-colors hover:text-ink"
              >
                <Minus className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <span className="min-w-7 text-center text-lg font-medium text-ink tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                tabIndex={showStickyBar ? 0 : -1}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center text-ink/70 transition-colors hover:text-ink"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <span className="font-display text-2xl leading-none font-bold tracking-[-0.015em] text-ink tabular-nums">
              <Price value={lineTotal} lang={lang} />
            </span>
          </div>

          {/* Row 2: Full-Width Add to Bag CTA */}
          <button
            type="button"
            onClick={handleAdd}
            tabIndex={showStickyBar ? 0 : -1}
            className="btn-tactile flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-none bg-[#7CCBE0] px-6 py-3 text-xs font-bold tracking-[0.14em] text-ink uppercase hover:bg-ink hover:text-pearl"
          >
            <span>{t("common.addToCart")}</span>
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
}
