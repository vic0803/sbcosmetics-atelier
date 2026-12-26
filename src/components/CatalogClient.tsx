"use client";

import { ArrowUpRight, Plus, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type ReactNode,
  Suspense,
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MOTION_DURATION_SEC, MOTION_EASE } from "@/lib/motion";
import { CurtainReveal } from "@/components/MotionPrimitives";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";
import { BUNDLES, type RitualBundle } from "@/data/bundles";
import {
  getCategoryLabel,
  PRODUCTS,
  type Category,
  type Product,
} from "@/data/products";
import { assetPath } from "@/lib/assets";
import type { Lang } from "@/lib/format";
import { Price } from "./Price";
import { ReleaseNewsletterSheet } from "./ReleaseNewsletterSheet";
import { Badge, Button } from "./ui";
import { useRovingTabs } from "@/hooks/useRovingTabs";
import { imageSrcSet } from "@/lib/responsive-image";

// The sidebar reduces the panel at lg. Reserve room for both prices and the action.
const catalogGrid = "grid auto-rows-fr grid-cols-2 gap-[var(--sb-grid-gap)] @[780px]:grid-cols-3 @[1060px]:grid-cols-4";
const catalogTile = "min-h-[380px] aspect-[4/5] md:aspect-auto md:min-h-[max(400px,60cqw)] @[780px]:min-h-[max(400px,40cqw)] @[1060px]:min-h-[max(400px,30cqw)] md:self-stretch";

type FilterKind = "all" | Category | "sets";
type CatalogSlide<T> = T | { id: string; kind: "coming-soon"; variant: FilterKind };

function MobileCatalogCarousel<T>({
  title,
  items,
  realCount,
  soonLabel,
  getKey,
  renderItem,
  resetKey,
  hideHeader = false,
}: {
  title: string;
  items: T[];
  realCount: number;
  soonLabel: string;
  getKey: (item: T) => string;
  renderItem: (item: T, idx: number) => ReactNode;
  resetKey: string;
  hideHeader?: boolean;
}) {
  const { lang } = useStore();
  const reducedMotion = useSafeReducedMotion();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  // New item set (filter / language switch): reset the active dot during render, scroll in an effect
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    setActiveIdx(0);
  }
  useEffect(() => {
    scrollerRef.current?.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
  }, [resetKey]);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idxAttr = entry.target.getAttribute("data-slide-idx");
            if (idxAttr !== null) {
              const parsed = Number(idxAttr);
              if (!Number.isNaN(parsed)) {
                setActiveIdx((prev) => (prev === parsed ? prev : parsed));
              }
            }
          }
        }
      },
      { root, threshold: 0.55 }
    );

    slideRefs.current.forEach((node) => {
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, [items.length, resetKey]);

  const scrollToSlide = (idx: number) => {
    setActiveIdx(idx);
    const target = slideRefs.current[idx];
    if (target) {
      target.scrollIntoView({
        behavior: reducedMotion ? "instant" : "smooth",
        inline: "start",
        block: "nearest",
      });
    }
  };

  const isOnComingSoon = activeIdx >= realCount;
  const counterNode = isOnComingSoon ? (
    <span className="sb-meta font-bold tracking-[0.14em] text-accent uppercase">
      {soonLabel}
    </span>
  ) : (
    <span className="sb-meta font-bold tracking-[0.14em] text-muted tabular-nums">
      <span className="text-ink">{activeIdx + 1}</span> / {realCount}
    </span>
  );

  return (
    <div>
      {!hideHeader && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-(length:--sb-font-lead) font-bold tracking-[-0.01em] text-ink uppercase">
            <span className="h-[1.5px] w-4 bg-accent" />
            <span>{title}</span>
          </h2>
          {counterNode}
        </div>
      )}

      <div
        ref={scrollerRef}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 scroll-pl-4 motion-safe:scroll-smooth sm:-mx-8 sm:px-8 sm:scroll-pl-8"
      >
        {items.map((item, idx) => (
          <div
            key={getKey(item)}
            ref={(node) => {
              slideRefs.current[idx] = node;
            }}
            data-slide-idx={idx}
            className="flex w-[84%] shrink-0 snap-start sm:w-[68%]"
          >
            {renderItem(item, idx)}
          </div>
        ))}
      </div>

      {(realCount > 1 || hideHeader) && (
        <div
          className={`mt-2.5 flex items-center ${
            hideHeader ? "justify-between gap-4" : "justify-center gap-1"
          }`}
          role="group"
          aria-label={`${title}: ${lang === "uk" ? "прогрес гортання" : "swipe progress"}`}
        >
          <div className="flex items-center gap-1">
            {items.slice(0, realCount).map((item, idx) => {
              const isActive = !isOnComingSoon && idx === activeIdx;
              return (
                <button
                  key={getKey(item)}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={
                    lang === "uk"
                      ? `Слайд ${idx + 1} з ${realCount}`
                      : `Slide ${idx + 1} of ${realCount}`
                  }
                  aria-current={isActive ? "true" : undefined}
                  className="flex h-11 min-w-6 items-center justify-center"
                >
                  <span
                    className={`block h-[2.5px] rounded-none transition-all duration-[var(--motion-medium)] ${
                      isActive
                        ? "w-7 bg-accent"
                        : "w-2 bg-ink/20 hover:bg-ink/40"
                    }`}
                  />
                </button>
              );
            })}
          </div>
          {hideHeader && counterNode}
        </div>
      )}
    </div>
  );
}

function EditorialBundleCard({
  bundle,
  lang,
  addLabel,
  onAdd,
}: {
  bundle: RitualBundle;
  lang: Lang;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <article className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-none border-0 bg-espresso ${catalogTile}`}>
      <img
        src={bundle.image}
        srcSet={imageSrcSet(bundle.image)}
        sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, 92vw"
        alt={bundle.name[lang]}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-[var(--motion-cinematic)] ease-[var(--ease-out)] lg:group-hover:scale-[1.04]"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink/45 via-ink/15 to-transparent transition-opacity duration-[var(--motion-slow)] lg:opacity-0 lg:group-hover:opacity-100" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-ink/90 via-ink/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[64%] bg-gradient-to-t from-ink/96 via-ink/74 to-transparent transition-opacity duration-[var(--motion-showcase)] ease-[var(--ease-out)] lg:opacity-0 lg:group-hover:opacity-100" />

      <div className="relative z-10 flex items-center justify-between p-4 transition-all duration-[var(--motion-slow)] ease-[var(--ease-out)] sm:p-5 lg:-translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
        <Badge variant="hit">{bundle.badge[lang]}</Badge>
      </div>

      <div className="relative z-10 mt-auto p-4 sm:p-5">
        <h2 className="line-clamp-2 sb-card-title font-semibold text-pearl">
          {bundle.name[lang]}
        </h2>

        <div className="grid grid-rows-[1fr] transition-all duration-[var(--motion-slow)] ease-[var(--ease-out)] lg:grid-rows-[0fr] lg:opacity-0 lg:delay-75 lg:group-hover:grid-rows-[1fr] lg:group-hover:opacity-100 lg:group-focus-within:grid-rows-[1fr] lg:group-focus-within:opacity-100">
          <div className="overflow-hidden">
            <p className="mt-1.5 line-clamp-2 sb-body-secondary font-medium text-accent/95">
              {bundle.subtitle[lang]}
            </p>
            <p className="mt-1 mb-2 line-clamp-2 sb-body-secondary text-pearl/78 lg:mb-6">
              {bundle.description[lang]}
            </p>
          </div>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-baseline gap-2 leading-none">
            <span className="sb-product-price font-semibold tracking-wide text-accent transition-colors duration-[var(--motion-medium)] lg:group-hover:text-pearl">
              <Price value={bundle.bundlePrice} lang={lang} />
            </span>
            <span className="text-(length:--sb-font-label) leading-none text-pearl/50 line-through">
              <Price value={bundle.originalPrice} lang={lang} />
            </span>
          </div>

          <button
            type="button"
            onClick={onAdd}
            aria-label={addLabel}
            className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center bg-surface text-ink transition-all duration-[var(--motion-slow)] ease-[var(--ease-out)] hover:bg-accent"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </button>
        </div>
      </div>
    </article>
  );
}

const COMING_SOON_COPY: Record<
  FilterKind,
  {
    eyebrow: Record<Lang, string>;
    title: Record<Lang, string>;
    description: Record<Lang, string>;
    cta: Record<Lang, string>;
    href: string;
    ariaLabel: Record<Lang, string>;
  }
> = {
  all: {
    eyebrow: { uk: "Лабораторія · Львів", en: "Lviv Lab · Small Batch" },
    title: { uk: "Скоро нова формула", en: "New Formula Arriving" },
    description: {
      uk: "Тестуємо наступний ботанічний засіб у малих партіях. Анонс релізу — першим в @sb.cosm.",
      en: "Testing our next small-batch botanical formula. First launch reveal on @sb.cosm.",
    },
    cta: { uk: "Дізнатися першою", en: "Follow Release" },
    href: "/atelier",
    ariaLabel: {
      uk: "Перейти до ательє Sophie Bilynska",
      en: "Explore Sophie Bilynska Atelier",
    },
  },
  face: {
    eyebrow: { uk: "Лабораторія · Обличчя", en: "Lviv Lab · Face Care" },
    title: { uk: "Скоро нова формула для обличчя", en: "New Facial Formula" },
    description: {
      uk: "Тестуємо наступний ботанічний засіб для щоденного догляду за шкірою обличчя. Анонс — першим в @sb.cosm.",
      en: "Testing our next small-batch botanical formula for daily facial care. First reveal on @sb.cosm.",
    },
    cta: { uk: "Дізнатися першою", en: "Follow Release" },
    href: "/atelier",
    ariaLabel: {
      uk: "Перейти до ательє Sophie Bilynska",
      en: "Explore Sophie Bilynska Atelier",
    },
  },
  body: {
    eyebrow: { uk: "Лабораторія · Тіло", en: "Lviv Lab · Body Ritual" },
    title: { uk: "Скоро новий ритуал для тіла", en: "New Body Ritual" },
    description: {
      uk: "Працюємо над новою текстурою з натуральними оліями та рослинними екстрактами. Анонс — першим в @sb.cosm.",
      en: "Formulating a new botanical body texture with cold-pressed oils. First reveal on @sb.cosm.",
    },
    cta: { uk: "Дізнатися першою", en: "Follow Release" },
    href: "/atelier",
    ariaLabel: {
      uk: "Перейти до ательє Sophie Bilynska",
      en: "Explore Sophie Bilynska Atelier",
    },
  },
  hair: {
    eyebrow: { uk: "Лабораторія · Волосся", en: "Lviv Lab · Hair Care" },
    title: { uk: "Скоро нова формула для волосся", en: "New Hair Formula" },
    description: {
      uk: "Тестуємо наступний ботанічний засіб для сили та блиску волосся у малих партіях. Анонс — першим в @sb.cosm.",
      en: "Testing our next small-batch botanical hair care formula. First reveal on @sb.cosm.",
    },
    cta: { uk: "Дізнатися першою", en: "Follow Release" },
    href: "/atelier",
    ariaLabel: {
      uk: "Перейти до ательє Sophie Bilynska",
      en: "Explore Sophie Bilynska Atelier",
    },
  },
  sets: {
    eyebrow: { uk: "Ательє · Набори", en: "Atelier · Gift Sets" },
    title: { uk: "Скоро новий подарунковий набір", en: "New Ritual Set Arriving" },
    description: {
      uk: "Готуємо нову лімітовану добірку засобів у фірмовому пакуванні. Або підберіть власний ритуал уже зараз.",
      en: "Curating our next limited botanical set in signature packaging. Or tailor your ritual today.",
    },
    cta: { uk: "Підібрати ритуал", en: "Build Your Ritual" },
    href: "/quiz",
    ariaLabel: {
      uk: "Підібрати ритуал: тест підбору догляду Sophie Bilynska",
      en: "Build Your Ritual: Sophie Bilynska ritual quiz",
    },
  },
};

function ComingSoonTile({
  lang,
  variant = "all",
  onFollowRelease,
}: {
  lang: Lang;
  variant?: FilterKind;
  onFollowRelease?: (contextLabel: string) => void;
}) {
  const copy = COMING_SOON_COPY[variant];
  const opensNewsletter = variant !== "sets" && Boolean(onFollowRelease);

  return (
    <article className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-none border-0 bg-espresso ${catalogTile}`}>
      <img
        src={assetPath("/assets/editorial/campaign-atelier.jpg")}
        srcSet={imageSrcSet(assetPath("/assets/editorial/campaign-atelier.jpg"))}
        sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, 92vw"
        alt={
          lang === "uk"
            ? "Нова формула в розробці у лабораторії Sophie Bilynska"
            : "New formula in development at Sophie Bilynska lab"
        }
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover opacity-30 transition-transform duration-[var(--motion-cinematic)] ease-[var(--ease-out)] lg:group-hover:scale-[1.04]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso via-ink/75 to-ink/55" />

      <div className="relative z-10 flex items-center justify-between p-4 sm:p-5">
        <Badge variant="comingSoon">
          {lang === "uk" ? "Незабаром" : "Coming Soon"}
        </Badge>
        <Sparkles className="h-4 w-4 text-accent/80" strokeWidth={1.75} />
      </div>

      <div className="relative z-10 mt-auto p-4 sm:p-5">
        <p className="mb-1.5 sb-meta font-semibold tracking-[0.14em] text-accent uppercase">
          {copy.eyebrow[lang]}
        </p>

        <h2 className="sb-card-title font-semibold text-pearl">
          {copy.title[lang]}
        </h2>

        <p className="mt-2 mb-5 sb-body-secondary text-pearl/80">
          {copy.description[lang]}
        </p>

        {opensNewsletter ? (
          <button
            type="button"
            onClick={() => onFollowRelease?.(copy.eyebrow[lang])}
            aria-label={copy.cta[lang]}
            className="group/cta flex w-full items-center justify-between gap-3 border-t border-pearl/12 pt-3.5 text-left"
          >
            <span className="sb-button-text font-semibold tracking-[0.12em] text-accent uppercase transition-colors group-hover/cta:text-pearl">
              {copy.cta[lang]}
            </span>

            <span className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center border border-pearl/35 bg-transparent text-pearl transition-colors group-hover/cta:border-accent group-hover/cta:bg-accent group-hover/cta:text-ink">
              <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </span>
          </button>
        ) : (
          <Link
            href={copy.href}
            aria-label={copy.ariaLabel[lang]}
            className="group/cta flex w-full items-center justify-between gap-3 border-t border-pearl/12 pt-3.5"
          >
            <span className="sb-button-text font-semibold tracking-[0.12em] text-accent uppercase transition-colors group-hover/cta:text-pearl">
              {copy.cta[lang]}
            </span>

            <span className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center border border-pearl/35 bg-transparent text-pearl transition-colors group-hover/cta:border-accent group-hover/cta:bg-accent group-hover/cta:text-ink">
              <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </span>
          </Link>
        )}
      </div>
    </article>
  );
}

const FILTER_KINDS: readonly FilterKind[] = ["all", "face", "body", "hair", "sets"];

/** Reads ?category= in its own Suspense boundary so only this null-rendering node is client-only. */
function CategoryParamSync({ onCategory }: { onCategory: (next: FilterKind) => void }) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("category") ?? "all";
  const normalized: FilterKind = FILTER_KINDS.includes(raw as FilterKind)
    ? (raw as FilterKind)
    : "all";
  useEffect(() => {
    onCategory(normalized);
  }, [normalized, onCategory]);
  return null;
}

export function CatalogClient({
  products = PRODUCTS,
}: {
  products?: Product[];
}) {
  const router = useRouter();
  const { hydrated, lang, t, addBundleToCart, openOverlay } = useStore();
  const prefersReducedMotion = useSafeReducedMotion();

  useEffect(() => {
    if (!hydrated) return;
    const nextTitle = `${t("catalog.title")} — Sophie Bilynska Cosmetics`;
    document.title = nextTitle;
    const raf = window.requestAnimationFrame(() => {
      document.title = nextTitle;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [hydrated, lang, t]);

  // Optimistic local state so category clicks respond in 0ms without waiting on router.replace.
  // The URL ?category= value is synced in by <CategoryParamSync/> after hydration, so the full
  // catalog is still server-rendered (useSearchParams here would bail the whole page out to CSR).
  const [activeFilter, setActiveFilter] = useState<FilterKind>("all");
  const [newsletterOpen, setNewsletterOpen] = useState(false);
  const [newsletterContext, setNewsletterContext] = useState<string | undefined>(
    undefined
  );
  const desktopGridRef = useRef<HTMLDivElement | null>(null);

  const openReleaseNewsletter = (label: string) => {
    setNewsletterContext(label);
    setNewsletterOpen(true);
  };

  const setFilter = (next: FilterKind) => {
    setActiveFilter(next);
    if (typeof window !== "undefined") {
      // Sticky sidebar is pinned at top-28 (112px). If the user has already scrolled past
      // the masthead, lock scroll right to the top of the grid so the sticky menu stays
      // stationary and Row 1 of the new category appears flush at the top without bringing
      // the masthead back down.
      const gridEl = desktopGridRef.current;
      const gridTop = gridEl
        ? Math.max(0, gridEl.getBoundingClientRect().top + window.scrollY - 112)
        : 0;
      if (gridTop > 0 && window.scrollY > gridTop + 4) {
        window.scrollTo({
          top: gridTop,
          behavior: "instant" as ScrollBehavior,
        });
      }
    }
    const url = next === "all" ? "/catalog" : `/catalog?category=${next}`;
    startTransition(() => {
      router.replace(url, { scroll: false });
    });
  };

  const faceProducts = useMemo(
    () =>
      products.filter((p) => p.category === "face").sort(
        (a, b) => b.reviews - a.reviews
      ),
    [products]
  );
  const bodyProducts = useMemo(
    () =>
      products.filter((p) => p.category === "body").sort(
        (a, b) => b.reviews - a.reviews
      ),
    [products]
  );
  const hairProducts = useMemo(
    () =>
      products.filter((p) => p.category === "hair").sort(
        (a, b) => b.reviews - a.reviews
      ),
    [products]
  );

  const faceSlides = useMemo<CatalogSlide<Product>[]>(
    () => [
      ...faceProducts,
      { id: "coming-soon-face", kind: "coming-soon", variant: "face" },
    ],
    [faceProducts]
  );
  const bodySlides = useMemo<CatalogSlide<Product>[]>(
    () => [
      ...bodyProducts,
      { id: "coming-soon-body", kind: "coming-soon", variant: "body" },
    ],
    [bodyProducts]
  );
  const hairSlides = useMemo<CatalogSlide<Product>[]>(
    () => [
      ...hairProducts,
      { id: "coming-soon-hair", kind: "coming-soon", variant: "hair" },
    ],
    [hairProducts]
  );
  const bundleSlides = useMemo<CatalogSlide<RitualBundle>[]>(
    () => [
      ...BUNDLES,
      { id: "coming-soon-sets", kind: "coming-soon", variant: "sets" },
    ],
    []
  );

  const filteredProducts = useMemo(() => {
    if (activeFilter === "sets") return [];
    const base =
      activeFilter === "all"
        ? [...products]
        : products.filter((p) => p.category === activeFilter);
    return base.sort((a, b) => b.reviews - a.reviews);
  }, [activeFilter, products]);

  const filters: { key: FilterKind; label: string; count: number }[] = [
    { key: "all", label: t("common.all"), count: products.length },
    {
      key: "face",
      label: getCategoryLabel("face", lang),
      count: faceProducts.length,
    },
    {
      key: "body",
      label: getCategoryLabel("body", lang),
      count: bodyProducts.length,
    },
    {
      key: "hair",
      label: getCategoryLabel("hair", lang),
      count: hairProducts.length,
    },
    { key: "sets", label: t("common.sets"), count: BUNDLES.length },
  ];

  const filterKeys = filters.map((f) => f.key);
  const mobileFilterTabs = useRovingTabs({
    keys: filterKeys,
    activeKey: activeFilter,
    onSelect: setFilter,
    idPrefix: "catalog-mobile-filter",
  });
  const desktopFilterTabs = useRovingTabs({
    keys: filterKeys,
    activeKey: activeFilter,
    onSelect: setFilter,
    idPrefix: "catalog-desktop-filter",
  });

  const renderMobileProductSlide = (item: CatalogSlide<Product>, idx: number) =>
    "kind" in item ? (
      <ComingSoonTile
        lang={lang}
        variant={item.variant}
        onFollowRelease={openReleaseNewsletter}
      />
    ) : (
      <ProductCard
        product={item}
        layout="editorial"
        density="compact"
        showTypeAtRest
        wholeCardLink
        heightClassName={catalogTile}
        index={idx}
      />
    );

  const renderMobileBundleSlide = (item: CatalogSlide<RitualBundle>) =>
    "kind" in item ? (
      <ComingSoonTile lang={lang} variant={item.variant} />
    ) : (
      <EditorialBundleCard
        bundle={item}
        lang={lang}
        addLabel={t("common.addToCart")}
        onAdd={() => {
          addBundleToCart(item.id);
          openOverlay("cart");
        }}
      />
    );

  return (
    <div data-header-theme="parchment" className="bg-parchment sb-page-top pb-8 lg:pb-20">
      <Suspense fallback={null}>
        <CategoryParamSync onCategory={setActiveFilter} />
      </Suspense>
      <section className="sb-container">
        {/* Compact Editorial Headline + Subtitle stacked on left; Quiz CTA flush right on desktop */}
        <div className="flex flex-col gap-2.5 pb-3 sm:pb-4 md:flex-row md:items-end md:justify-between md:gap-8 md:pb-5">
          <div className="min-w-0">
            <h1 className="sb-page-title font-bold text-ink uppercase lg:whitespace-nowrap">
              {prefersReducedMotion ? (
                t("catalog.title")
              ) : (
                <CurtainReveal delay={0.06}>{t("catalog.title")}</CurtainReveal>
              )}
            </h1>

            <motion.p
              initial={
                prefersReducedMotion
                  ? false
                  : { clipPath: "inset(0 100% 0 0)", opacity: 0.2 }
              }
              animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
              transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION_SEC.cinematic, delay: 0.16, ease: MOTION_EASE.out }}
              className="mt-2 hidden text-(length:--sb-font-body) leading-relaxed text-ink-soft/80 md:block lg:text-(length:--sb-font-lead)"
            >
              {t("catalog.subtitle")}
            </motion.p>
          </div>

          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { clipPath: "inset(0 100% 0 0)", opacity: 0.2 }
            }
            animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
            transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION_SEC.cinematic, delay: 0.18, ease: MOTION_EASE.out }}
            className="shrink-0 md:ml-auto md:pb-0.5"
          >
            <Link
              href="/quiz"
              className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap py-2 sb-meta font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:text-accent"
            >
              <Sparkles className="h-4 w-4 text-accent" strokeWidth={2} />
              <span className="border-b border-ink/40 pb-0.5 transition-colors group-hover:border-accent">
                {t("hero.ctaSecondary")}
              </span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </motion.div>
        </div>

        {/* Mobile & Tablet (< lg): Horizontal Underline Category Filter Tabs (clean flex gap, zero collision) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION_SEC.showcase, delay: 0.06, ease: MOTION_EASE.out }}
          className="mt-1 lg:hidden"
        >
          <div
            role="tablist"
            aria-label={t("catalog.title")}
            className="no-scrollbar -mx-4 flex items-center gap-6 overflow-x-auto px-4 sm:-mx-8 sm:px-8 md:mx-0 md:justify-center md:gap-8 md:px-0"
          >
            {filters.map((f) => {
              const active = f.key === activeFilter;
              return (
                <div key={f.key} className="flex shrink-0 justify-center">
                  <button
                    type="button"
                    {...mobileFilterTabs.getTabProps(f.key)}
                    onClick={() => setFilter(f.key)}
                    className={`relative inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-1 sb-label tracking-[0.12em] uppercase transition-colors ${
                      active ? "font-bold text-ink" : "font-medium text-ink-soft hover:text-ink"
                    }`}
                  >
                    <span>{f.label}</span>
                    <span
                      className={`text-(length:--sb-font-micro) font-semibold tabular-nums transition-colors ${
                        active ? "text-accent" : "text-muted"
                      }`}
                    >
                      {f.count}
                    </span>
                    {active && (
                      <motion.span
                        layoutId="catalog-filter-underline"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-none bg-accent"
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* MOBILE (< md): Grouped Horizontal Swipe Carousels */}
        <motion.div
          key={`mobile-${activeFilter}`}
          {...mobileFilterTabs.panelProps}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION_SEC.showcase, delay: 0.1, ease: MOTION_EASE.out }}
          className={`md:hidden ${activeFilter === "all" ? "mt-5 space-y-8" : "mt-4"}`}
        >
          {activeFilter === "all" && (
            <>
              <MobileCatalogCarousel
                title={getCategoryLabel("face", lang)}
                items={faceSlides}
                realCount={faceProducts.length}
                soonLabel={lang === "uk" ? "Скоро" : "Soon"}
                getKey={(item) => item.id}
                resetKey={`all-face-${lang}`}
                renderItem={renderMobileProductSlide}
              />
              <MobileCatalogCarousel
                title={getCategoryLabel("body", lang)}
                items={bodySlides}
                realCount={bodyProducts.length}
                soonLabel={lang === "uk" ? "Скоро" : "Soon"}
                getKey={(item) => item.id}
                resetKey={`all-body-${lang}`}
                renderItem={renderMobileProductSlide}
              />
              <MobileCatalogCarousel
                title={getCategoryLabel("hair", lang)}
                items={hairSlides}
                realCount={hairProducts.length}
                soonLabel={lang === "uk" ? "Скоро" : "Soon"}
                getKey={(item) => item.id}
                resetKey={`all-hair-${lang}`}
                renderItem={renderMobileProductSlide}
              />
              <MobileCatalogCarousel
                title={t("common.sets")}
                items={bundleSlides}
                realCount={BUNDLES.length}
                soonLabel={lang === "uk" ? "Скоро" : "Soon"}
                getKey={(item) => item.id}
                resetKey={`all-sets-${lang}`}
                renderItem={renderMobileBundleSlide}
              />
            </>
          )}

          {activeFilter === "face" && (
            <MobileCatalogCarousel
              title={getCategoryLabel("face", lang)}
              items={faceSlides}
              realCount={faceProducts.length}
              soonLabel={lang === "uk" ? "Скоро" : "Soon"}
              getKey={(item) => item.id}
              resetKey={`face-${lang}`}
              renderItem={renderMobileProductSlide}
              hideHeader
            />
          )}

          {activeFilter === "body" && (
            <MobileCatalogCarousel
              title={getCategoryLabel("body", lang)}
              items={bodySlides}
              realCount={bodyProducts.length}
              soonLabel={lang === "uk" ? "Скоро" : "Soon"}
              getKey={(item) => item.id}
              resetKey={`body-${lang}`}
              renderItem={renderMobileProductSlide}
              hideHeader
            />
          )}

          {activeFilter === "hair" && (
            <MobileCatalogCarousel
              title={getCategoryLabel("hair", lang)}
              items={hairSlides}
              realCount={hairProducts.length}
              soonLabel={lang === "uk" ? "Скоро" : "Soon"}
              getKey={(item) => item.id}
              resetKey={`hair-${lang}`}
              renderItem={renderMobileProductSlide}
              hideHeader
            />
          )}

          {activeFilter === "sets" && (
            <MobileCatalogCarousel
              title={t("common.sets")}
              items={bundleSlides}
              realCount={BUNDLES.length}
              soonLabel={lang === "uk" ? "Скоро" : "Soon"}
              getKey={(item) => item.id}
              resetKey={`sets-${lang}`}
              renderItem={renderMobileBundleSlide}
              hideHeader
            />
          )}
        </motion.div>

        {/* TABLET & DESKTOP (md+): Left Vertical Category Sidebar (lg+) + 3-Col Desktop Product Grid */}
        <div
          ref={desktopGridRef}
          className="hidden md:mt-6 md:block lg:mt-6 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start lg:gap-10 xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-12"
        >
          {/* Desktop Left Sticky Category Column (lightweight borderless underline style) */}
          <aside
            aria-label={t("catalog.title")}
            className="hidden lg:sticky lg:top-28 lg:block"
          >
            <nav role="tablist" aria-orientation="vertical" className="flex flex-col gap-1.5">
              {filters.map((f) => {
                const active = f.key === activeFilter;
                return (
                  <button
                    key={f.key}
                    type="button"
                    {...desktopFilterTabs.getTabProps(f.key)}
                    onClick={() => setFilter(f.key)}
                    className={`group/cat relative flex items-center justify-between py-2.5 text-left transition-colors duration-[var(--motion-fast)] ${
                      active
                        ? "font-bold text-ink"
                        : "font-medium text-ink-soft hover:text-ink"
                    }`}
                  >
                    <span className="sb-body tracking-[0.12em] uppercase">
                      {f.label}
                    </span>
                    <span
                      className={`sb-label font-semibold tabular-nums transition-colors ${
                        active
                          ? "text-accent"
                          : "text-muted group-hover/cat:text-ink"
                      }`}
                    >
                      {f.count}
                    </span>

                    {/* Subtle hover underline for inactive tabs */}
                    {!active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-ink/25 transition-transform duration-[var(--motion-medium)] ease-[var(--ease-out)] group-hover/cat:scale-x-100"
                      />
                    )}

                    {/* Spring-animated active bottom underline */}
                    {active && (
                      <motion.span
                        layoutId="catalog-sidebar-underline"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-none bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Grid responds to the panel remaining after the sidebar */}
          <motion.div
            key={`desktop-${activeFilter}`}
            {...desktopFilterTabs.panelProps}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION_SEC.showcase, delay: 0.08, ease: MOTION_EASE.out }}
            className="@container min-w-0"
          >
            {activeFilter === "sets" ? (
              <div className={catalogGrid}>
                {BUNDLES.map((bundle) => (
                  <EditorialBundleCard
                    key={bundle.id}
                    bundle={bundle}
                    lang={lang}
                    addLabel={t("common.addToCart")}
                    onAdd={() => {
                      addBundleToCart(bundle.id);
                      openOverlay("cart");
                    }}
                  />
                ))}

                {/* Editorial Slot: Build Your Ritual -> /quiz */}
                <ComingSoonTile lang={lang} variant="sets" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-none border border-line bg-surface p-10 text-center sm:p-14">
                <p className="font-display text-(length:--sb-font-card-title) font-bold text-ink">
                  {t("catalog.empty")}
                </p>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setFilter("all")}
                  className="mt-5"
                >
                  {t("catalog.reset")}
                </Button>
              </div>
            ) : (
              <div className={catalogGrid}>
                {filteredProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    layout="editorial"
                    density="compact"
                    showTypeAtRest
                    wholeCardLink
                    heightClassName={catalogTile}
                    index={idx}
                  />
                ))}

                {/* Editorial Slot: Coming Soon tile completing the 4-col grid */}
                <ComingSoonTile
                  lang={lang}
                  variant={activeFilter}
                  onFollowRelease={openReleaseNewsletter}
                />
              </div>
            )}
          </motion.div>
        </div>
      </section>

      <ReleaseNewsletterSheet
        open={newsletterOpen}
        onClose={() => setNewsletterOpen(false)}
        contextLabel={newsletterContext}
      />
    </div>
  );
}
