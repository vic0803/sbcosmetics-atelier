"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Sparkles,
  Star,
} from "lucide-react";
import { InstagramIcon } from "@/components/icons/InstagramIcon";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import { Badge, Button, ButtonLink, IconButton } from "@/components/ui";
import { useRovingTabs } from "@/hooks/useRovingTabs";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "motion/react";
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  CurtainReveal,
  LUXURY_EASE,
  ParallaxMedia,
  Reveal,
} from "@/components/MotionPrimitives";
import { CreamAlchemySection } from "@/components/CreamAlchemySection";
import { ProductCard } from "@/components/ProductCard";
import { SilkVeilHero } from "@/components/SilkVeilHero";
import { useStore } from "@/context/StoreContext";
import { BUNDLES } from "@/data/bundles";
import {
  getProductById,
  PRODUCTS,
  type LocalizedText,
  type Product,
} from "@/data/products";
import { CLIENT_REVIEWS } from "@/data/reviews";
import { assetPath } from "@/lib/assets";
import { formatPrice } from "@/lib/format";
import { MOTION_DURATION_MS } from "@/lib/motion";
import { Price } from "./Price";
import { imageSrcSet, imageVariant } from "@/lib/responsive-image";

// Curated 6 flagship products for homepage "#signature-formulas" carousel (day-cream has its own video section below)
const HOME_SHOWCASE_PRODUCT_IDS = [
  "serum-gel",
  "gel-mask",
  "eye-cream",
  "shampoo",
  "toner-aloe",
  "face-foam",
] as const;

// Dark-navy floating packshots used ONLY inside the homepage "#signature-formulas" dark carousel
// (catalog and PDP keep their warm light-parchment studio galleries untouched)
const HOME_SHOWCASE_DARK_IMAGES: Record<string, string> = {
  "serum-gel": "/assets/products/serum-gel-dark.jpg",
  "eye-cream": "/assets/products/eye-cream-dark.jpg",
  shampoo: "/assets/products/shampoo-dark.jpg",
  "gel-mask": "/assets/products/gel-mask-dark.jpg",
  "toner-aloe": "/assets/products/toner-aloe-dark.jpg",
  "face-foam": "/assets/products/face-foam-dark.jpg",
};

// Two-layer editorial copy for "#signature-formulas": 1-line product type at rest -> formula name + benefit on hover
const HOME_SHOWCASE_COPY: Record<
  string,
  {
    restTitle: { uk: string; en: string };
    hoverTitle: { uk: string; en: string };
    hoverDesc: { uk: string; en: string };
  }
> = {
  "serum-gel": {
    restTitle: { uk: "Гель-сироватка", en: "Gel Serum" },
    hoverTitle: { uk: "Дотик шовку", en: "Silk Touch" },
    hoverDesc: {
      uk: "Зволоження та пружність для обличчя й шиї",
      en: "Weightless hydration and silky glow under makeup",
    },
  },
  "eye-cream": {
    restTitle: { uk: "Крем для очей", en: "Eye & Face Cream" },
    hoverTitle: { uk: "Кофеїн + Гіалурон", en: "Caffeine + Hyaluronic Acid" },
    hoverDesc: {
      uk: "Зменшує набряки та сліди втоми навколо очей.",
      en: "Reduces puffiness and signs of fatigue.",
    },
  },
  shampoo: {
    restTitle: { uk: "Твердий шампунь", en: "Shampoo Bar" },
    hoverTitle: { uk: "Об’єм та зміцнення", en: "Volume & Strength" },
    hoverDesc: {
      uk: "Ріст, сила коренів та природна легкість",
      en: "Root strength, natural volume, and healthy growth",
    },
  },
  "gel-mask": {
    restTitle: { uk: "Гель-маска під очі", en: "Gel Eye Mask" },
    hoverTitle: { uk: "Рідкі патчі", en: "Liquid Patches" },
    hoverDesc: {
      uk: "Експрес-свіжість і ліфтинг для зони навколо очей",
      en: "10-minute cooling lift and freshness for under-eyes",
    },
  },
  "toner-aloe": {
    restTitle: { uk: "Освіжаючий тонік", en: "Face Toner" },
    hoverTitle: { uk: "Фреш Алое", en: "Fresh Aloe" },
    hoverDesc: {
      uk: "Комфорт, оновлення pH і зволоження після вмивання",
      en: "pH-restoring aloe hydrosol with botanical comfort",
    },
  },
  "face-foam": {
    restTitle: { uk: "Делікатна пінка", en: "Cleansing Foam" },
    hoverTitle: { uk: "Щоденне очищення", en: "Daily Botanical Cleanse" },
    hoverDesc: {
      uk: "Повітряна піна з ромашкою без сухості та стягнутості",
      en: "Airy chamomile foam that cleanses without stripping",
    },
  },
};

interface ActiveAccordionItem {
  num: string;
  key: string;
  shortLabel: LocalizedText;
  name: LocalizedText;
  role: LocalizedText;
  desc: LocalizedText;
  image?: string;
  productIds: string[];
}

const INCI_ACCORDION: ActiveAccordionItem[] = [
  {
    num: "01",
    key: "hyaluronic",
    shortLabel: { uk: "Гіалуронова", en: "Hyaluronic" },
    name: { uk: "Гіалуронова кислота", en: "Hyaluronic Acid" },
    role: { uk: "Глибоке зволоження", en: "Deep Hydration" },
    desc: {
      uk: "Біоферментована гіалуронова кислота притягує та утримує вологу всередині епідермісу, миттєво розгладжуючи лінії зневоднення без липкості.",
      en: "Bio-fermented hyaluronic acid binds water inside the epidermis, visibly plumping dehydration lines with zero sticky feel.",
    },
    productIds: ["serum-gel", "eye-cream"],
  },
  {
    num: "02",
    key: "aloe-co2",
    shortLabel: { uk: "Алое CO₂", en: "Aloe CO₂" },
    name: { uk: "CO₂-екстракт алое вера", en: "CO₂ Aloe Vera Extract" },
    role: { uk: "Чисте заспокоєння", en: "Pure Botanical Calm" },
    desc: {
      uk: "Надкритична екстракція без нагрівання зберігає 100% біоактивних полісахаридів, знімаючи почервоніння та сухість реактивної шкіри.",
      en: "Cold supercritical extraction preserves 100% of active polysaccharides to quiet redness and comfort reactive skin.",
    },
    productIds: ["toner-aloe", "serum-gel"],
  },
  {
    num: "03",
    key: "caffeine",
    shortLabel: { uk: "Кофеїн", en: "Caffeine" },
    name: { uk: "Кофеїн", en: "Botanical Caffeine" },
    role: { uk: "Дренаж і свіжий погляд", en: "Depuffing & Energy" },
    desc: {
      uk: "Активує ранкову мікроциркуляцію, помітно зменшує набряки під очима та прибирає сліди втоми вже за 10 хвилин.",
      en: "Stimulates morning microcirculation to visibly reduce under-eye puffiness and fatigue in 10 minutes.",
    },
    productIds: ["gel-mask", "eye-cream"],
  },
  {
    num: "04",
    key: "succinic",
    shortLabel: { uk: "Янтарна 0,2%", en: "Succinic 0.2%" },
    name: { uk: "Янтарна кислота 0,2%", en: "Succinic Acid 0.2%" },
    role: { uk: "Делікатне оновлення", en: "Gentle Daily Renewal" },
    desc: {
      uk: "М'яко вирівнює тон і текстуру пор без лущення, печіння чи фоточутливості — підходить навіть для щоденного догляду чутливої шкіри.",
      en: "Gently refines tone and pores without peeling or stinging—safe for everyday sensitive-skin glow.",
    },
    image: "/assets/editorial/journal-actives.jpg",
    productIds: ["toner-aloe"],
  },
  {
    num: "05",
    key: "panthenol",
    shortLabel: { uk: "D-пантенол", en: "D-Panthenol" },
    name: { uk: "D-пантенол & Рослинні олії", en: "D-Panthenol & Plant Lipids" },
    role: { uk: "Захист бар'єру", en: "Lipid Barrier Seal" },
    desc: {
      uk: "Провітамін B5 у парі з холоднопресованими оліями мигдалю, виноградних кісточок та ши відновлюють ліпідний бар'єр від вітру й сухого повітря.",
      en: "Provitamin B5 paired with cold-pressed almond, grapeseed, and shea oils rebuild skin resilience against cold and dry air.",
    },
    productIds: ["day-cream", "body-cream"],
  },
];

/** Native horizontal full-screen snap-scroll deck for mobile Act 2 (zero arrows, live progress pill/lines). */
function MobileSwipeDeck<T>({
  items,
  getKey,
  renderItem,
  resetKey,
  theme = "dark",
}: {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T, idx: number) => ReactNode;
  resetKey: string;
  theme?: "dark" | "light";
}) {
  const { lang } = useStore();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  // New item set (tab / language switch): reset the active dot during render, scroll in an effect
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    setActiveIdx(0);
  }
  useEffect(() => {
    scrollerRef.current?.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
  }, [resetKey]);

  const syncIndexFromScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(items.length - 1, next));
    setActiveIdx((prev) => (prev === clamped ? prev : clamped));
  };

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
      target.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      return;
    }
    const el = scrollerRef.current;
    if (el) {
      el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:hidden">
      {/* Full-bleed horizontal snap container */}
      <div
        ref={scrollerRef}
        onScroll={syncIndexFromScroll}
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory items-start overflow-x-auto scroll-smooth"
      >
        {items.map((item, idx) => (
          <div
            key={getKey(item)}
            ref={(node) => {
              slideRefs.current[idx] = node;
            }}
            data-slide-idx={idx}
            className="w-full shrink-0 snap-center px-4 sm:px-8"
          >
            {renderItem(item, idx)}
          </div>
        ))}
      </div>

      {/* Minimalist swipe progress bar (expanding aqua line + subtle dots) */}
      {items.length > 1 && (
        <div
          className="mt-0.5 flex shrink-0 items-center justify-center gap-1 px-4"
          role="group"
          aria-label={lang === "uk" ? "Прогрес гортання" : "Swipe progress"}
        >
          {items.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={getKey(item)}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={
                  lang === "uk"
                    ? `Слайд ${idx + 1} з ${items.length}`
                    : `Slide ${idx + 1} of ${items.length}`
                }
                aria-current={isActive ? "true" : undefined}
                className="flex h-6 min-w-6 items-center justify-center"
              >
                <span
                  className={`block h-[3px] rounded-none transition-all duration-300 ${
                    isActive
                      ? "w-8 bg-accent"
                      : theme === "light"
                        ? "w-2 bg-ink/20 hover:bg-ink/40"
                        : "w-2 bg-pearl/25 hover:bg-pearl/45"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * True viewport-locked parallax window aperture (`clip-path: inset(0)` + `fixed inset-0`):
 * The workshop backdrop is pinned to the viewport glass — it NEVER scrolls up or down by even 1px
 * in either scroll direction, only subtly zooms in 3D while the quote & inset card glide across it!
 */
function LabParallaxStage({
  lang,
  atelierCta,
}: {
  lang: "uk" | "en";
  atelierCta: string;
}) {
  const stageRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useSafeReducedMotion();
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "end start"],
  });

  // Background workshop photo: pinned 100% stationary to viewport glass, only subtle 3D zoom
  const bgScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.0, 1.07, 1.13]);

  // Symmetrical 3D foreground float for the right product card (identical scrolling down OR up)
  const cardFloatY = useTransform(scrollYProgress, [0, 0.5, 1], [76, 0, -76]);
  const cardScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.96, 1, 0.98]);

  return (
    <section
      ref={stageRef}
      data-header-theme="sapphire"
      className="relative flex min-h-[100dvh] items-center overflow-hidden bg-espresso py-24 text-pearl [clip-path:inset(0)] lg:py-28"
    >
      {/* LAYER 0: Truly viewport-fixed workshop backdrop masked strictly to this section via clip-path */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.img
          loading="lazy"
          decoding="async"
          src={assetPath("/assets/editorial/campaign-atelier.jpg")}
          srcSet={imageSrcSet(assetPath("/assets/editorial/campaign-atelier.jpg"))}
          sizes="100vw"
          alt="Sophie Bilynska Lviv botanical laboratory"
          style={prefersReducedMotion ? undefined : { scale: bgScale }}
          className="h-full w-full object-cover will-change-transform"
        />
        <div className="pointer-events-none absolute inset-0 bg-ink/58" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/82 via-ink/30 to-ink/52" />
      </div>

      {/* LAYER 1: Scrolling foreground quote & floating product inset */}
      <div className="sb-container relative z-10 grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
        {/* Left: Editorial Manifesto Quote */}
        <div className="lg:col-span-7">
          <p className="border-l-2 border-accent pl-3 text-xs font-bold tracking-[0.2em] text-accent uppercase">
            {lang === "uk" ? "За лаштунками лабораторії · Львів" : "Behind the Lviv Lab"}
          </p>
          <blockquote className="mt-4 sb-section-title-compact font-semibold text-pearl lg:mt-5">
            {lang === "uk"
              ? "«Справжній догляд не маскує шкіру — він повертає їй спокій, природний бар'єр і власне сяйво.»"
              : "“True skincare never masks skin — it restores calm, strengthens the barrier, and reveals your own glow.”"}
          </blockquote>
          <p className="mt-4 max-w-xl text-xs leading-relaxed text-pearl/78 sm:text-sm lg:mt-6 lg:text-base">
            {lang === "uk"
              ? "Софія Білинська — сертифікований технолог. Кожну формулу ми створюємо й тестуємо вручну малими партіями зі 100% еко-складників."
              : "Sophie Bilynska, certified cosmetic technologist. Every formula is compounded and checked by hand in small batches with 100% eco ingredients."}
          </p>
          <div className="mt-5 lg:mt-8">
            <Link
              href="/atelier"
              className="group inline-flex items-center gap-2.5 text-xs font-bold tracking-[0.18em] text-pearl uppercase transition-colors hover:text-accent"
            >
              <span className="border-b border-pearl/45 pb-0.5 group-hover:border-accent">
                {atelierCta}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {/* Right: Floating Foreground Product Visual (symmetrical parallax in both scroll directions) */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: cardFloatY, scale: cardScale }}
          className="lg:col-span-5"
        >
          <div className="relative overflow-hidden bg-ink shadow-[0_28px_70px_rgba(0,0,0,0.55)]">
            <img
              loading="lazy"
              decoding="async"
              src={assetPath("/assets/editorial/campaign-giftset.jpg")}
              srcSet={imageSrcSet(assetPath("/assets/editorial/campaign-giftset.jpg"))}
              sizes="(min-width: 1024px) 34vw, 92vw"
              alt={lang === "uk" ? "Малі партії ательє Sophie Bilynska" : "Sophie Bilynska small-batch formulas"}
              className="aspect-[16/10] w-full object-cover lg:aspect-[4/4]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/85 to-transparent" />
            <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between text-(length:--sb-font-micro) font-bold tracking-[0.18em] text-pearl/90 uppercase">
              <span className="border-l-2 border-accent pl-2.5 text-accent">
                {lang === "uk" ? "Малі партії" : "Small Batches"}
              </span>
              <span>Lviv · UA</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/** Muted loop video: attaches source after hero entrance settles, then plays/pauses on scroll with zero React re-renders. */
function LazyLoopVideo({ src, poster, className }: { src: string; poster: string; className?: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    let visible = false;
    let loaded = false;

    const ensureSource = () => {
      if (loaded) return;
      loaded = true;
      video.src = src;
      video.load();
    };

    // Defer video network load until after the hero entrance animation finishes
    const idleTimer = window.setTimeout(ensureSource, 1200);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          ensureSource();
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { rootMargin: "250px 0px" }
    );
    io.observe(video);

    return () => {
      window.clearTimeout(idleTimer);
      io.disconnect();
    };
  }, [src]);

  return (
    <video
      ref={ref}
      className={className}
      muted
      loop
      playsInline
      preload="metadata"
      poster={poster}
    />
  );
}

export function HomeClient({
  products = PRODUCTS,
}: {
  products?: Product[];
}) {
  const {
    hydrated,
    lang,
    t,
    addProductToCart,
    addBundleToCart,
    openOverlay,
    resolveProduct,
  } = useStore();

  useEffect(() => {
    if (!hydrated) return;
    const nextTitle =
      lang === "uk"
        ? "Sophie Bilynska Cosmetics — Натуральна косметика"
        : "Sophie Bilynska Cosmetics — Botanical Skincare";
    document.title = nextTitle;
    const raf = window.requestAnimationFrame(() => {
      document.title = nextTitle;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [hydrated, lang]);

  // Act 1: Hero & runway refs for scroll-driven silk organza sweep (stable against mobile URL-bar resize)
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroRunwayRef = useRef<HTMLDivElement | null>(null);
  const stableViewportRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  // Act 1: Sticky hero exit choreography (0 = hero fully visible, 1 = next section covers it)
  const prefersReducedMotion = useSafeReducedMotion();
  const { scrollY } = useScroll();
  const heroReveal = useMotionValue(0);
  const heroExit = useMotionValue(0);
  const mobileExitLift = useMotionValue(0);

  // Hero scroll choreography (165svh stage = 65svh living-skin scrub + 100svh Act 2 takeover):
  // - 10px -> 0.62*vh: stone sculpture comes alive from fingertips (heroReveal 0 -> 1) while pinned
  // - 0.65*vh -> 1.65*vh: Act 2 slides over the now-living hero (heroExit 0 -> 1)
  const HERO_RUNWAY_RATIO = 0.65;
  const getStableVh = () => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    // Ignore mobile browser URL-bar height changes (width unchanged) so runwayPx & mobileExitLift never jump mid-scroll
    if (
      stableViewportRef.current.height === 0 ||
      Math.abs(w - stableViewportRef.current.width) > 1
    ) {
      stableViewportRef.current = { width: w, height: h };
    }
    return stableViewportRef.current.height;
  };
  const syncHeroScroll = (y: number) => {
    const vh = getStableVh();
    const isMobile = (window.innerWidth || 0) < 1024;
    const runwayPx = heroRunwayRef.current?.offsetHeight || vh * HERO_RUNWAY_RATIO;
    // On mobile, give a brief 76px lead-in so the browser bottom bar hides and the CTA glides down smoothly before the face transition starts
    const revealStartPx = isMobile ? 76 : 10;
    const revealSpan = Math.max(1, runwayPx - revealStartPx);
    heroReveal.set(Math.min(1, Math.max(0, (y - revealStartPx) / revealSpan)));

    const exitY = Math.max(0, y - runwayPx);
    heroExit.set(Math.min(1, Math.max(0, exitY / vh)));
    mobileExitLift.set(-exitY);

    // Once Act 2 completely covers the sticky Hero, hide the Hero from the compositor
    // so its WebGL/sticky layers can never bleed through or cause tile gaps below Act 2.
    if (heroSectionRef.current) {
      const shouldHide = y >= runwayPx + vh + 24;
      const nextVis = shouldHide ? "hidden" : "visible";
      if (heroSectionRef.current.style.visibility !== nextVis) {
        heroSectionRef.current.style.visibility = nextVis;
      }
    }
  };
  useMotionValueEvent(scrollY, "change", syncHeroScroll);
  useEffect(() => {
    const onResize = () => syncHeroScroll(window.scrollY);
    onResize();
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const desktopMatch = useMediaQuery(DESKTOP_QUERY);
  const viewportMode: "unknown" | "mobile" | "desktop" =
    desktopMatch === null ? "unknown" : desktopMatch ? "desktop" : "mobile";
  const isDesktop = viewportMode === "desktop";

  const toBlurFilter = (v: number) => (v <= 0.15 ? "none" : `blur(${v.toFixed(1)}px)`);

  // --- DESKTOP ANIMATION: subtle float upward (-56px/-50px) with immediate fade/blur on scroll ---
  const desktopTextBlur = useTransform(heroExit, [0, 0.50], [0, 14]);
  const desktopTextFilter = useTransform(desktopTextBlur, toBlurFilter);
  const desktopTextOpacity = useTransform(heroExit, [0.05, 0.55], [1, 0]);
  const desktopTextY = useTransform(heroExit, [0, 0.60], [0, -56]);

  const desktopCtaBlur = useTransform(heroExit, [0, 0.38], [0, 14]);
  const desktopCtaFilter = useTransform(desktopCtaBlur, toBlurFilter);
  const desktopCtaOpacity = useTransform(heroExit, [0.02, 0.38], [1, 0]);
  const desktopCtaY = useTransform(heroExit, [0, 0.45], [0, -50]);

  // --- MOBILE ANIMATION: stays steady during living-skin scrub, then lifts 1:1 with Act 2 ---
  const mobileScrollLift = mobileExitLift;

  const mobileEyebrowBlur = useTransform(heroExit, [0, 0.18], [0, 8]);
  const mobileEyebrowFilter = useTransform(mobileEyebrowBlur, toBlurFilter);
  const mobileEyebrowOpacity = useTransform(heroExit, [0, 0.18], [1, 0]);
  const mobileEyebrowY = useTransform(heroExit, [0, 0.20], [0, -20]);

  const mobileCtaBlur = useTransform(heroExit, [0.25, 0.42], [0, 14]);
  const mobileCtaFilter = useTransform(mobileCtaBlur, toBlurFilter);
  const mobileCtaOpacity = useTransform(heroExit, [0.25, 0.42], [1, 0]);

  const mobileTitleBlur = useTransform(heroExit, [0.38, 0.58], [0, 14]);
  const mobileTitleFilter = useTransform(mobileTitleBlur, toBlurFilter);
  const mobileTitleOpacity = useTransform(heroExit, [0.38, 0.58], [1, 0]);

  const heroProofOpacity = useTransform(heroExit, [0, 0.20], [1, 0]);
  const heroVeilOpacity = useTransform(heroExit, [0.25, 1], [0, 0.22]);

  // Combined styles conditionally bound to viewport mode (stay undefined before mount so desktop never flashes mobile MotionValues on refresh)
  const heroEyebrowStyle =
    prefersReducedMotion || viewportMode === "unknown"
      ? undefined
      : isDesktop
        ? { filter: desktopTextFilter, opacity: desktopTextOpacity, y: desktopTextY }
        : { filter: mobileEyebrowFilter, opacity: mobileEyebrowOpacity, y: mobileEyebrowY };

  const heroTitleStyle =
    prefersReducedMotion || viewportMode === "unknown"
      ? undefined
      : isDesktop
        ? { filter: desktopTextFilter, opacity: desktopTextOpacity, y: desktopTextY }
        : { filter: mobileTitleFilter, opacity: mobileTitleOpacity, y: mobileScrollLift };

  const heroCtaStyle =
    prefersReducedMotion || viewportMode === "unknown"
      ? undefined
      : isDesktop
        ? { filter: desktopCtaFilter, opacity: desktopCtaOpacity, y: desktopCtaY }
        : { filter: mobileCtaFilter, opacity: mobileCtaOpacity, y: mobileScrollLift };

  const heroProofStyle =
    prefersReducedMotion || viewportMode === "unknown"
      ? undefined
      : isDesktop
        ? { opacity: heroProofOpacity, y: desktopTextY }
        : { opacity: heroProofOpacity, y: mobileScrollLift };
  // Act 5: INCI accordion open key + WAI-ARIA roving tabs
  const [openActiveKey, setOpenActiveKey] = useState<string>("hyaluronic");
  const activesTabs = useRovingTabs({
    keys: INCI_ACCORDION.map((item) => item.key),
    activeKey: openActiveKey,
    onSelect: setOpenActiveKey,
    idPrefix: "home-actives",
  });

  const showcaseProducts = HOME_SHOWCASE_PRODUCT_IDS.map((id) =>
    products.find((p) => p.id === id)
  ).filter((p): p is Product => Boolean(p));

  // Desktop circular GPU carousel for Act 2 (zero React re-renders during animation, clean rapid-click stacking, drag snap)
  const desktopCarouselRef = useRef<HTMLDivElement | null>(null);
  const desktopTrackRef = useRef<HTMLDivElement | null>(null);
  const carouselOffsetRef = useRef(0);
  const carouselTargetRef = useRef(0);
  const carouselAnimRafRef = useRef(0);
  const desktopDragRef = useRef({
    active: false,
    startX: 0,
    startOffset: 0,
    moved: false,
  });
  const [isDesktopDragging, setIsDesktopDragging] = useState(false);
  const [desktopSlideIdx, setDesktopSlideIdx] = useState(0);
  const desktopSlideIdxRef = useRef(0);

  const activeDesktopCount = showcaseProducts.length;
  const showDesktopControls = activeDesktopCount > 2;
  const loopedShowcaseProducts = showDesktopControls
    ? [
        ...showcaseProducts.map((p) => ({ product: p, copy: 0 })),
        ...showcaseProducts.map((p) => ({ product: p, copy: 1 })),
        ...showcaseProducts.map((p) => ({ product: p, copy: 2 })),
      ]
    : showcaseProducts.map((p) => ({ product: p, copy: 0 }));

  const cancelCarouselAnim = () => {
    if (carouselAnimRafRef.current) {
      window.cancelAnimationFrame(carouselAnimRafRef.current);
      carouselAnimRafRef.current = 0;
    }
  };

  const getDesktopCardStep = () => {
    const track = desktopTrackRef.current;
    if (!track) return 420;
    const firstSlide = track.firstElementChild as HTMLElement | null;
    if (!firstSlide) return 420;
    const rectWidth = firstSlide.getBoundingClientRect().width;
    return rectWidth > 0 ? rectWidth : firstSlide.offsetWidth || 420;
  };

  const normalizeOffset = (rawOffset: number, step: number) => {
    const loopWidth = activeDesktopCount * step;
    if (loopWidth <= 0) return rawOffset;
    let offset = rawOffset;
    // Keep strictly inside the middle copy [-2 * loopWidth, -loopWidth) so 3+ cards exist on BOTH sides
    while (offset > -loopWidth) offset -= loopWidth;
    while (offset <= -loopWidth * 2) offset += loopWidth;
    return offset;
  };

  const paintTrack = (offset: number) => {
    carouselOffsetRef.current = offset;
    if (desktopTrackRef.current) {
      desktopTrackRef.current.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
    }
  };

  const syncVisibleSlidesInert = () => {
    const viewport = desktopCarouselRef.current;
    const track = desktopTrackRef.current;
    if (!viewport || !track) return;
    const vpRect = viewport.getBoundingClientRect();
    if (vpRect.width <= 0) return;
    const slides = track.children;
    for (let i = 0; i < slides.length; i += 1) {
      const slide = slides[i] as HTMLElement;
      const rect = slide.getBoundingClientRect();
      const overlap =
        Math.min(rect.right, vpRect.right) - Math.max(rect.left, vpRect.left);
      const isVisible = overlap >= Math.min(rect.width * 0.25, 60);
      if (isVisible) {
        slide.inert = false;
        slide.removeAttribute("aria-hidden");
      } else {
        slide.inert = true;
        slide.setAttribute("aria-hidden", "true");
      }
    }
  };

  const syncSlideIdxFromOffset = (offset: number, step: number) => {
    const loopWidth = activeDesktopCount * step;
    if (loopWidth <= 0) return;
    const normalized = ((-offset % loopWidth) + loopWidth) % loopWidth;
    const idx = Math.round(normalized / step) % activeDesktopCount;
    desktopSlideIdxRef.current = idx;
    setDesktopSlideIdx((prev) => (prev === idx ? prev : idx));
  };

  const animateTrackTo = (targetOffset: number, durationMs: number = MOTION_DURATION_MS.showcase) => {
    if (!showDesktopControls) return;
    const step = getDesktopCardStep();
    if (step <= 0) return;
    cancelCarouselAnim();

    carouselTargetRef.current = targetOffset;
    // Update progress indicator ONCE up-front (zero React re-renders during the 60/120fps rAF slide!)
    syncSlideIdxFromOffset(targetOffset, step);

    const startOffset = carouselOffsetRef.current;
    const delta = targetOffset - startOffset;
    if (prefersReducedMotion || durationMs <= 0 || Math.abs(delta) < 0.5) {
      const settled = normalizeOffset(targetOffset, step);
      carouselTargetRef.current = settled;
      paintTrack(settled);
      syncVisibleSlidesInert();
      return;
    }

    // Start time comes from the first rAF timestamp (same clock as performance.now(), keeps render pure)
    let startTime: number | null = null;
    const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

    const frame = (now: number) => {
      startTime ??= now;
      const t = Math.min(1, (now - startTime) / durationMs);
      paintTrack(startOffset + delta * easeOutCubic(t));
      if (t < 1) {
        carouselAnimRafRef.current = window.requestAnimationFrame(frame);
      } else {
        carouselAnimRafRef.current = 0;
        const settled = normalizeOffset(targetOffset, step);
        carouselTargetRef.current = settled;
        paintTrack(settled);
        syncVisibleSlidesInert();
      }
    };
    carouselAnimRafRef.current = window.requestAnimationFrame(frame);
  };

  const scrollDesktopByOneCard = (direction: -1 | 1) => {
    if (!showDesktopControls) return;
    const step = getDesktopCardStep();
    if (step <= 0) return;
    // Stack rapid clicks cleanly from the current snapped target (never freezes half-way between cards)
    const base = carouselAnimRafRef.current
      ? carouselTargetRef.current
      : Math.round(carouselOffsetRef.current / step) * step;
    const normalizedBase = normalizeOffset(base, step);
    if (!carouselAnimRafRef.current) {
      paintTrack(normalizedBase);
    }
    animateTrackTo(normalizedBase - direction * step, MOTION_DURATION_MS.showcase);
  };

  const scrollDesktopToStep = (stepIdx: number) => {
    if (!showDesktopControls) return;
    const step = getDesktopCardStep();
    const loopWidth = activeDesktopCount * step;
    if (loopWidth <= 0) return;
    const base = normalizeOffset(carouselOffsetRef.current, step);
    paintTrack(base);
    const currentNormalized = ((-base % loopWidth) + loopWidth) % loopWidth;
    const desired = stepIdx * step;
    let delta = desired - currentNormalized;
    if (delta > loopWidth / 2) delta -= loopWidth;
    if (delta < -loopWidth / 2) delta += loopWidth;
    animateTrackTo(base - delta, MOTION_DURATION_MS.showcase);
  };

  useEffect(() => {
    if (!showDesktopControls) return;
    const snapToCurrentIdx = (resetToZero = false) => {
      const step = getDesktopCardStep();
      if (step <= 0) return;
      const targetIdx = resetToZero ? 0 : desktopSlideIdxRef.current % activeDesktopCount;
      const offset = -((activeDesktopCount + targetIdx) * step);
      carouselTargetRef.current = offset;
      paintTrack(offset);
      syncVisibleSlidesInert();
      if (resetToZero) {
        desktopSlideIdxRef.current = 0;
        setDesktopSlideIdx(0);
      }
    };
    const raf = window.requestAnimationFrame(() => snapToCurrentIdx(true));
    const container = desktopCarouselRef.current;
    let ro: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        cancelCarouselAnim();
        snapToCurrentIdx(false);
      });
      ro.observe(container);
    }
    return () => {
      cancelCarouselAnim();
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [showDesktopControls, activeDesktopCount, lang]);

  const handleDesktopMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !showDesktopControls) return;
    cancelCarouselAnim();
    const step = getDesktopCardStep();
    const normalized = normalizeOffset(carouselOffsetRef.current, step);
    paintTrack(normalized);
    desktopDragRef.current = {
      active: true,
      startX: e.pageX,
      startOffset: normalized,
      moved: false,
    };
    setIsDesktopDragging(true);
  };

  const handleDesktopMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const drag = desktopDragRef.current;
    if (!drag.active) return;
    const dx = e.pageX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
    }
    if (drag.moved) {
      e.preventDefault();
      const step = getDesktopCardStep();
      paintTrack(normalizeOffset(drag.startOffset + dx, step));
    }
  };

  const endDesktopMouseDrag = () => {
    if (!desktopDragRef.current.active) return;
    const wasMoved = desktopDragRef.current.moved;
    desktopDragRef.current.active = false;
    setIsDesktopDragging(false);
    if (wasMoved) {
      if (
        document.activeElement instanceof HTMLElement &&
        desktopCarouselRef.current?.contains(document.activeElement)
      ) {
        document.activeElement.blur();
      }
      const step = getDesktopCardStep();
      if (step > 0) {
        const snapped = Math.round(carouselOffsetRef.current / step) * step;
        animateTrackTo(snapped, 340);
      }
    }
    window.setTimeout(() => {
      desktopDragRef.current.moved = false;
    }, 60);
  };

  const handleDesktopClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (desktopDragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const careCategories = [
    {
      key: "face" as const,
      num: "01",
      href: "/catalog?category=face",
      desktopLabel: { uk: "Для обличчя", en: "For Face" },
      mobileTab: { uk: "Обличчя", en: "Face" },
      mobileCta: { uk: "Догляд для обличчя", en: "Face Care" },
      desktopImage: "/assets/editorial/care-face.jpg",
      mobileImage: "/assets/editorial/care-face-mobile.jpg",
    },
    {
      key: "body" as const,
      num: "02",
      href: "/catalog?category=body",
      desktopLabel: { uk: "Для тіла", en: "For Body" },
      mobileTab: { uk: "Тіло", en: "Body" },
      mobileCta: { uk: "Догляд для тіла", en: "Body Care" },
      desktopImage: "/assets/editorial/care-body.jpg",
      mobileImage: "/assets/editorial/care-body-mobile.jpg",
    },
    {
      key: "hair" as const,
      num: "03",
      href: "/catalog?category=hair",
      desktopLabel: { uk: "Для волосся", en: "For Hair" },
      mobileTab: { uk: "Волосся", en: "Hair" },
      mobileCta: { uk: "Догляд для волосся", en: "Hair Care" },
      desktopImage: "/assets/editorial/care-hair.jpg",
      mobileImage: "/assets/editorial/care-hair-mobile.jpg",
    },
  ];
  const [activeCareKey, setActiveCareKey] = useState<"face" | "body" | "hair">("face");
  const careTabs = useRovingTabs({
    keys: ["face", "body", "hair"] as const,
    activeKey: activeCareKey,
    onSelect: setActiveCareKey,
    idPrefix: "home-care",
  });
  const careTouchStartXRef = useRef<number | null>(null);
  const activeCare =
    careCategories.find((cat) => cat.key === activeCareKey) ?? careCategories[0];

  const handleCareTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    careTouchStartXRef.current = e.touches[0]?.clientX ?? null;
  };
  const handleCareTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (careTouchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? careTouchStartXRef.current;
    const dx = endX - careTouchStartXRef.current;
    careTouchStartXRef.current = null;
    if (Math.abs(dx) < 40) return;
    const idx = careCategories.findIndex((c) => c.key === activeCareKey);
    const nextIdx =
      dx < 0
        ? (idx + 1) % careCategories.length
        : (idx - 1 + careCategories.length) % careCategories.length;
    setActiveCareKey(careCategories[nextIdx].key);
  };

  return (
    <div className="overflow-x-clip">
      {/* ==================== ACT 1: HERO — STICKY 100DVH PORTRAIT + LIVING-SKIN SCROLL RUNWAY ==================== */}
      <section
        ref={heroSectionRef}
        data-header-theme="hero"
        className="sticky top-0 z-0 h-[100lvh] min-h-[max(580px,100dvh)] overflow-hidden bg-paper lg:top-[min(0px,calc(100svh-756px))] lg:h-[100svh] lg:min-h-[756px] xl:top-[min(0px,calc(100svh-720px))] xl:min-h-[720px]"
      >
          {/* Single responsive Sculptural -> Living Portrait (isolated in z-0 so WebGL canvas stays strictly behind veil & copy) */}
          <div className="pointer-events-auto absolute inset-0 z-0 overflow-hidden">
            <SilkVeilHero
              src={assetPath("/assets/hero/hero-sculpture.jpg?v=2")}
              desktopSrc={assetPath("/assets/hero/hero-sculpture-wide.jpg?v=2")}
              livingSrc={assetPath("/assets/hero/hero-living.jpg?v=2")}
              desktopLivingSrc={assetPath("/assets/hero/hero-living-wide.jpg?v=2")}
              alt={
                lang === "uk"
                  ? "Порцелянова гладкість і сяйво шкіри Sophie Bilynska Cosmetics"
                  : "Porcelain smoothness and radiant skin with Sophie Bilynska Cosmetics"
              }
              revealProgress={heroReveal}
              scrollProgress={heroExit}
              objectPosition={[0.5, 0.42]}
              desktopObjectPosition={[1, 0.5]}
              desktopShimmerMinX={0.44}
              enableShimmer={false}
              className="h-full w-full"
              imgClassName="object-cover object-[50%_42%] lg:object-right"
            />
          </div>

        {/* Mobile-only feather-soft bottom scrim strictly over wrists/lower third (face stays 100% untouched; z-[4] sits cleanly above z-0 WebGL) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-[44%] bg-gradient-to-t from-ink/62 via-ink/24 to-transparent lg:hidden"
        />

        {/* Soft ink veil deepens the portrait as the next section slides over the sticky hero */}
        <motion.div
          aria-hidden="true"
          style={prefersReducedMotion ? { opacity: 0 } : { opacity: heroVeilOpacity }}
          className="pointer-events-none absolute inset-0 z-[5] bg-ink"
        />

        <div className="pointer-events-none relative z-10 flex h-[100dvh] w-full flex-col transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid lg:h-full lg:grid-cols-12 lg:transition-none">
          {/* Copy Column: Mobile = centered eyebrow + title + CTAs; Desktop = flush-aligned to the "S" of SOPHIE BILYNSKA (lg: 74px, xl: 82px) */}
          <div className="pointer-events-auto relative z-10 flex h-full min-h-0 flex-col justify-between px-5 pb-[calc(92px+env(safe-area-inset-bottom,0px))] pt-[calc(100px+env(safe-area-inset-top,0px))] text-ink sm:px-8 lg:col-span-6 lg:items-start lg:pb-6 lg:pl-[74px] lg:pr-4 lg:pt-[112px] xl:pl-[82px] 2xl:pb-10 2xl:pt-[136px]">
            {/* Mobile-only top masthead eyebrow centered cleanly beneath the header */}
            <motion.div style={heroEyebrowStyle} className="flex justify-center lg:hidden">
              <motion.p
                initial={
                  prefersReducedMotion
                    ? false
                    : { clipPath: "inset(0 100% 0 0)", opacity: 0.2 }
                }
                animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
                transition={{ duration: 0.85, ease: LUXURY_EASE }}
                className="eyebrow inline-flex items-center justify-center gap-2 text-center text-[12px] text-ink/80"
              >
                <span>
                  {lang === "uk"
                    ? "· Еко-косметика ручної роботи · Львів ·"
                    : "· Handmade Eco Cosmetics · Lviv ·"}
                </span>
              </motion.p>
            </motion.div>

            <div className="w-full max-w-[640px] lg:flex lg:h-full lg:flex-col lg:justify-between xl:max-w-[780px] 2xl:max-w-[920px]">
              {/* Top Editorial Group: Desktop Eyebrow + Monumental Stacked Headline + Desktop Subtitle */}
              <div>
                {/* Desktop eyebrow (dissolves softly at start of scroll) */}
                <motion.div style={heroEyebrowStyle} className="hidden lg:block">
                  <motion.p
                    initial={
                      prefersReducedMotion
                        ? false
                        : { clipPath: "inset(0 100% 0 0)", opacity: 0.2 }
                    }
                    animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
                    transition={{ duration: 0.85, ease: LUXURY_EASE }}
                    className="eyebrow hidden items-center gap-2.5 text-ink/75 lg:inline-flex"
                  >
                    <span>
                      {lang === "uk"
                        ? "· Еко-косметика ручної роботи · Львів ·"
                        : "· Handmade Eco Cosmetics · Lviv ·"}
                    </span>
                  </motion.p>
                </motion.div>

                {/* Main Headline & Subtitle: compact 2-line centered poster lockup above CTA on mobile (face 100% open), 5-line editorial stack on desktop */}
                <motion.div style={heroTitleStyle}>
                  <h1
                    className={`font-display text-center text-[clamp(1.6rem,7vw,2.35rem)] leading-[1.08] font-bold uppercase lg:mt-6 lg:text-left lg:text-[clamp(3.4rem,min(6.8vw,9.4svh),9rem)] lg:leading-[0.96] 2xl:mt-8 ${
                      lang === "uk" ? "tracking-[0.02em] lg:tracking-[-0.005em]" : "tracking-[0.025em] lg:tracking-[-0.015em]"
                    }`}
                  >
                    {(() => {
                      const mobileLines =
                        lang === "uk"
                          ? ["Дотик природи", "у кожній краплі"]
                          : ["The touch of nature", "in every drop"];

                      const desktopLines =
                        lang === "uk"
                          ? [
                              { text: "Дотик", outline: false, tracking: "" },
                              { text: "природи", outline: false, tracking: "" },
                              { text: "у кожній", outline: true, tracking: "tracking-[0.045em]" },
                              { text: "краплі", outline: true, tracking: "tracking-[0.045em]" },
                            ]
                          : [
                              { text: "The touch", outline: false, tracking: "" },
                              { text: "of nature", outline: false, tracking: "" },
                              { text: "in every", outline: true, tracking: "tracking-[0.03em]" },
                              { text: "drop", outline: true, tracking: "tracking-[0.03em]" },
                            ];

                      const content = (
                        <>
                          {/* Mobile: Compact 2-line pearl-white centered lockup right above CTA (keeps face, eyes & lips 100% unobstructed) */}
                          <span className="block text-pearl [text-shadow:0_2px_16px_rgba(14,22,30,0.38)] lg:hidden">
                            {mobileLines.map((text) => (
                              <span
                                key={`m-${lang}-${text}`}
                                className="block whitespace-nowrap"
                              >
                                {text}
                              </span>
                            ))}
                          </span>

                          {/* Desktop: 4-line architectural stack (2 solid + 2 outline) */}
                          <span className="hidden lg:block">
                            {desktopLines.map((line) => (
                              <span
                                key={`d-${lang}-${line.text}`}
                                className={`block whitespace-nowrap ${
                                  line.outline
                                    ? `text-outline-ink mt-[0.06em] px-[2px] -mx-[2px] py-[0.02em] ${line.tracking}`
                                    : "text-ink"
                                }`}
                              >
                                {line.text}
                              </span>
                            ))}
                          </span>
                        </>
                      );

                      return prefersReducedMotion ? (
                        content
                      ) : (
                        <CurtainReveal delay={0.14} duration={0.88}>
                          {content}
                        </CurtainReveal>
                      );
                    })()}
                  </h1>

                  {/* Subtitle shown on desktop: 24–27px */}
                  <motion.p
                    initial={
                      prefersReducedMotion
                        ? false
                        : { clipPath: "inset(0 100% 0 0)", opacity: 0.2 }
                    }
                    animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
                    transition={{ duration: 0.9, delay: 0.18, ease: LUXURY_EASE }}
                    className="mt-5 hidden max-w-[450px] text-[24px] leading-[1.35] text-ink-soft lg:mt-[min(40px,4svh)] lg:block xl:text-[27px]"
                  >
                    {t("hero.subtitle")}
                  </motion.p>
                </motion.div>
              </div>

              {/* Bottom Hero Anchor: Primary CTA + Hairline + Quiet Proof Facts with guaranteed breathing room above CTAs */}
              <div className="mt-4 lg:mt-5 xl:mt-6">
                <motion.div
                  style={heroCtaStyle}
                  className="mt-4 flex flex-col items-center gap-3 lg:mt-0 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5 lg:gap-y-3 lg:pb-4 xl:flex-nowrap xl:gap-8 2xl:pb-5"
                >
                  <div className="flex w-full justify-center lg:w-auto">
                    <Link
                      href="/catalog"
                      className="btn-tactile inline-flex min-h-[54px] w-full max-w-[300px] shrink-0 items-center justify-center gap-3 whitespace-nowrap bg-ink px-7 py-3.5 sb-button-text font-bold tracking-[0.14em] text-surface uppercase shadow-lg hover:bg-accent hover:text-ink lg:min-h-[60px] lg:w-auto lg:max-w-none lg:px-6 lg:py-4 xl:min-h-[62px] xl:px-10"
                    >
                      <span>{lang === "uk" ? "Колекція" : "Collection"}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 lg:h-5 lg:w-5" strokeWidth={2.2} />
                    </Link>
                  </div>

                  <div className="flex justify-center">
                    <a
                      href="#ritual-finder"
                      className="group inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap py-1 sb-button-text font-bold tracking-[0.12em] text-pearl uppercase transition-colors hover:text-aqua lg:py-2 lg:text-ink lg:hover:text-accent"
                    >
                      <Sparkles className="h-4 w-4 text-aqua lg:h-[18px] lg:w-[18px] lg:text-accent" strokeWidth={2} />
                      <span className="border-b border-pearl/55 pb-0.5 group-hover:border-aqua lg:border-ink/40 lg:group-hover:border-accent">
                        {lang === "uk" ? "Пройти підбір за 30 с" : "30-Sec Ritual Finder"}
                      </span>
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 lg:h-[18px] lg:w-[18px]" />
                    </a>
                  </div>
                </motion.div>

                <motion.div style={heroProofStyle} className="hidden lg:block">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.65, delay: 0.48 }}
                    className="hidden flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line-strong/60 pt-4 text-xs font-semibold tracking-[0.12em] text-ink-soft/75 uppercase lg:flex 2xl:pt-5"
                  >
                    <span>100% {lang === "uk" ? "еко-активи" : "eco actives"}</span>
                    <span className="text-accent">·</span>
                    <span>{lang === "uk" ? "Малі партії" : "Small batches"}</span>
                    <span className="text-accent">·</span>
                    <span>{lang === "uk" ? "Власне виробництво" : "In-house crafted"}</span>
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 65svh transparent scroll runway: holds sticky Hero pinned while scroll scrubs stone -> living skin before Act 2 slides up */}
      <div
        ref={heroRunwayRef}
        aria-hidden="true"
        data-header-theme="hero"
        className="pointer-events-none h-[65svh]"
      />

      {/* Everything after the hero rides on an isolated opaque layer (no CSS transform so fixed window apertures pin to the viewport) */}
      <div className="relative z-10 isolate bg-ivory">
      {/* ==================== ACT 2: BESTSELLERS — DEEP SLATE NAVY GALLERY ==================== */}
      <section
        id="signature-formulas"
        data-theme="dark"
        data-header-theme="navy"
        className="relative overflow-hidden border-t border-accent/20 bg-ink pt-6 pb-8 text-pearl shadow-[0_-24px_48px_-12px_rgba(14,22,30,0.22)] sm:py-10 lg:pt-20 lg:pb-16 xl:pt-24 xl:pb-20"
      >
        <div className="relative mx-auto w-full lg:w-[min(calc(100%-2*var(--page-gutter)),var(--content-max))]">
          {/* MOBILE HEADER: 2-line justified slogan + "ОБРАНО ВАМИ" flush over "ІКОНИ" + Edge-to-Edge Title */}
          <div className="sb-container shrink-0 lg:hidden">
            <p className="w-full text-[clamp(0.95rem,4.13vw,2.04rem)] leading-[1.3] font-normal tracking-[-0.015em] text-pearl/80">
              {lang === "uk" ? (
                <>
                  <span className="block w-full text-justify [text-align-last:justify]">
                    Любов із першого дотику, що стає вашим улюбленим ритуалом
                  </span>
                  <span className="block w-full text-justify [text-align-last:justify]">
                    догляду. Чисті активи, які дарують бездоганне сяйво.
                  </span>
                </>
              ) : (
                <>
                  <span className="block w-full text-justify [text-align-last:justify]">
                    Love at first touch, becoming your favorite self-care
                  </span>
                  <span className="block w-full text-justify [text-align-last:justify]">
                    ritual. Pure actives that reveal a flawless glow.
                  </span>
                </>
              )}
            </p>

            <p className="mt-4 w-fit whitespace-nowrap text-[clamp(1.05rem,4.7vw,1.45rem)] leading-none font-bold tracking-[0.12em] text-accent uppercase">
              {lang === "uk" ? "Обрано вами" : "Chosen by You"}
            </p>
            <h2 className="mt-1 w-full whitespace-nowrap font-display text-[clamp(1.9rem,8.2vw,3.3rem)] leading-[0.96] font-bold tracking-[0.02em] uppercase text-pearl">
              {t("home.bestsellersTitle")}
            </h2>
          </div>

          {/* DESKTOP HEADER (Variant V): Top Editorial Row — Stacked <1440px, Cap-Aligned Side-by-Side "ОБРАНО ВАМИ   ІКОНИ КРАСИ" >=1440px */}
          <div className="hidden lg:mb-4 lg:flex lg:items-center lg:justify-between lg:gap-8 xl:mb-5">
            <div className="flex flex-col min-[1440px]:flex-row min-[1440px]:items-start min-[1440px]:gap-5">
              <p className="whitespace-nowrap text-[24px] leading-none font-medium tracking-[0.16em] text-accent uppercase xl:text-[26px] min-[1440px]:pt-[4px]">
                {lang === "uk" ? "Обрано вами" : "Chosen by You"}
              </p>
              <h2 className="mt-2.5 font-display text-[2.75rem] leading-[0.92] font-semibold tracking-[0.025em] uppercase text-pearl [-webkit-text-stroke:0.9px_currentColor] [paint-order:stroke_fill] xl:text-[3.35rem] min-[1440px]:mt-0 2xl:text-[3.85rem]">
                {t("home.bestsellersTitle")}
              </h2>
            </div>

            <div className="flex items-center gap-5 xl:gap-7">
              <Link
                href="/catalog"
                className="group inline-flex items-center gap-2.5 text-sm font-semibold tracking-[0.16em] text-pearl uppercase transition-colors hover:text-accent xl:text-base"
              >
                <span>{lang === "uk" ? "Каталог" : "Catalog"}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 xl:h-5 xl:w-5" />
              </Link>

              {showDesktopControls && (
                <div className="flex items-center gap-3.5">
                  <IconButton
                    variant="inverse"
                    size="md"
                    icon={ArrowLeft}
                    iconStrokeWidth={1.65}
                    onClick={() => scrollDesktopByOneCard(-1)}
                    aria-label={lang === "uk" ? "Попередня картка" : "Previous card"}
                    className="border-0"
                  />

                  <div
                    className="flex items-center gap-2.5"
                    aria-label={lang === "uk" ? "Прогрес каруселі" : "Carousel progress"}
                  >
                    {Array.from({ length: activeDesktopCount }).map((_, idx) => {
                      const isActive = idx === desktopSlideIdx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => scrollDesktopToStep(idx)}
                          aria-label={lang === "uk" ? `Позиція ${idx + 1} з ${activeDesktopCount}` : `Position ${idx + 1} of ${activeDesktopCount}`}
                          aria-current={isActive ? "true" : undefined}
                          className="flex h-6 items-center justify-center px-0.5"
                        >
                          <span
                            className={`block h-[2.5px] rounded-none transition-all duration-300 ${
                              isActive
                                ? "w-9 bg-accent"
                                : "w-4 bg-pearl/40 hover:bg-pearl/70"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <IconButton
                    variant="inverse"
                    size="md"
                    icon={ArrowRight}
                    iconStrokeWidth={1.65}
                    onClick={() => scrollDesktopByOneCard(1)}
                    aria-label={lang === "uk" ? "Наступна картка" : "Next card"}
                    className="border-0"
                  />
                </div>
              )}
            </div>
          </div>

          {/* MAIN SHOWCASE BODY (Full-Width Horizontal Gallery: 3-up on MacBook, 4-up on Wide/4K/5K; Swipe Deck on Mobile) */}
          <div className="mt-2 lg:mt-0">
            <div className="flex min-h-0 w-full flex-col lg:block">
              {/* Mobile: Single-card horizontal swipe deck */}
              <MobileSwipeDeck
                items={showcaseProducts}
                getKey={(p) => p.id}
                resetKey={`hits-${lang}`}
                renderItem={(product, idx) => {
                  const copy = HOME_SHOWCASE_COPY[product.id];
                  return (
                    <ProductCard
                      product={product}
                      variant="dark"
                      layout="editorial"
                      wholeCardLink
                      seamlessDark
                      heightClassName="aspect-[4/4.6]"
                      titleOverride={copy?.restTitle[lang]}
                      hoverSubtitle={copy?.hoverTitle[lang]}
                      hoverDescription={copy?.hoverDesc[lang]}
                      imageOverride={
                        HOME_SHOWCASE_DARK_IMAGES[product.id]
                          ? assetPath(HOME_SHOWCASE_DARK_IMAGES[product.id])
                          : undefined
                      }
                      index={idx}
                    />
                  );
                }}
              />

              {/* Desktop: Full-Width Container-Query Circular GPU Carousel (3 full cards on MacBook, 4 full cards on Wide/4K/5K) */}
              <div
                ref={desktopCarouselRef}
                onMouseDown={handleDesktopMouseDown}
                onMouseMove={handleDesktopMouseMove}
                onMouseUp={endDesktopMouseDrag}
                onMouseLeave={endDesktopMouseDrag}
                onClickCapture={handleDesktopClickCapture}
                className={`showcase-carousel hidden select-none overflow-hidden lg:block lg:h-[500px] xl:h-[540px] 2xl:h-[560px] ${
                  showDesktopControls
                    ? isDesktopDragging
                      ? "cursor-grabbing"
                      : "cursor-grab"
                    : ""
                }`}
              >
                <div
                  ref={desktopTrackRef}
                  className="flex h-full flex-nowrap gap-0 will-change-transform"
                >
                  {loopedShowcaseProducts.map(({ product, copy }, idx) => {
                    const cardCopy = HOME_SHOWCASE_COPY[product.id];
                    return (
                      <div
                        key={`${product.id}-copy-${copy}`}
                        className="showcase-slide h-full"
                      >
                        <ProductCard
                          product={product}
                          variant="dark"
                          layout="editorial"
                          wholeCardLink
                          seamlessDark
                          heightClassName="h-full"
                          titleOverride={cardCopy?.restTitle[lang]}
                          hoverSubtitle={cardCopy?.hoverTitle[lang]}
                          hoverDescription={cardCopy?.hoverDesc[lang]}
                          imageOverride={
                            HOME_SHOWCASE_DARK_IMAGES[product.id]
                              ? assetPath(HOME_SHOWCASE_DARK_IMAGES[product.id])
                              : undefined
                          }
                          index={idx}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* Desktop: Centered 2-tier editorial closing statement under the carousel (original copy with visual hierarchy) */}
              <div className="mx-auto mt-10 hidden max-w-[840px] text-center lg:block xl:mt-11">
                <p className="text-[22px] leading-[1.3] font-medium text-pearl/95 xl:text-[26px]">
                  {lang === "uk"
                    ? "Любов із першого дотику, що стає вашим улюбленим ритуалом догляду."
                    : "Love at first touch. A ritual you'll return to."}
                </p>
                <p className="mt-2.5 text-[18.5px] leading-[1.5] font-normal text-pearl/70 xl:text-[21px]">
                  {lang === "uk"
                    ? "Чисті активи, які дарують бездоганне сяйво."
                    : "Pure actives for a naturally radiant glow."}
                </p>
              </div>
            </div>
          </div>

          {/* Mobile-only bottom link */}
          <div className="mt-1.5 flex shrink-0 justify-center px-4 sm:px-8 lg:hidden">
            <Link
              href="/catalog"
              className="group inline-flex items-center gap-2 text-sm font-bold tracking-[0.14em] text-pearl/90 uppercase hover:text-accent"
            >
              <span>{lang === "uk" ? "Каталог" : "Catalog"}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== ACT 2B: FORMULA ALCHEMY — SCROLL-SCRUBBED CREAM VIDEO ==================== */}
      <CreamAlchemySection
        product={products.find((p) => p.id === "day-cream")}
      />

      {/* ==================== V2 TRUST BAR — MOBILE + DESKTOP 4-PILLAR PROOF STRIP ==================== */}
      <section
        data-header-theme="paper"
        className="sb-section-compact bg-ivory"
      >
        <div className="sb-container relative">
          {/* Mobile-only clean architectural crosshair (+) with symmetrical top/bottom vertical inset */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line lg:hidden"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-5 bottom-5 left-1/2 w-px -translate-x-1/2 bg-line lg:hidden"
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-line">
            {(lang === "uk"
              ? [
                  { n: "01", label: "100% еко-активи", sub: "Чисті CO₂-екстракти" },
                  { n: "02", label: "Малі партії", sub: "Свіже виробництво · Львів" },
                  { n: "03", label: "Технолог-розробник", sub: "Прозорий INCI кожної формули" },
                  { n: "04", label: "Безкоштовна НП", sub: "На замовлення від 2 000 ₴" },
                ]
              : [
                  { n: "01", label: "100% Eco Actives", sub: "Pure CO₂ botanical extracts" },
                  { n: "02", label: "Small Batches", sub: "Hand-compounded · Lviv" },
                  { n: "03", label: "Certified Technologist", sub: "Honest INCI on every formula" },
                  { n: "04", label: "Free Delivery", sub: "Nova Poshta from 2,000\u202F₴" },
                ]
            ).map((item, idx) => (
              <div
                key={item.n}
                className={`py-4 sm:py-5 lg:px-6 lg:py-2 ${
                  idx % 2 === 0 ? "pr-4 sm:pr-6" : "pl-4 sm:pl-6"
                } ${idx === 0 ? "lg:pl-0" : ""} ${idx === 3 ? "lg:pr-0" : ""}`}
              >
                <p className="sb-micro font-bold tracking-[0.18em] text-accent uppercase">
                  {item.n}
                </p>
                <p className="mt-1 font-display sb-lead font-semibold text-ink">
                  {item.label}
                </p>
                <p className="mt-1 sb-body-secondary text-muted">
                  {item.sub}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== ACT 2.5: INTERACTIVE TRAVERTINE CARE SHOWCASE (DESKTOP HOVER + MOBILE TAP/SWIPE) ==================== */}
      <section
        data-header-theme="paper"
        className="relative overflow-hidden bg-[#F6F0E9] [contain:layout_paint]"
      >
        {/* Subtle top gradient bridge from #F5F2EB Trust Bar into #F6F0E9 travertine canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 bg-gradient-to-b from-ivory to-transparent"
        />

        {/* MOBILE VERSION (< lg): 1. Header -> 2. Travertine Stone Composition (85-90% width, swipeable) -> 3. Tabs -> 4. Dynamic CTA -> 5. Full Catalog */}
        <div className="sb-container relative z-10 pt-10 pb-14 lg:hidden">
          <div className="mx-auto max-w-[460px]">
            {/* 1. Header */}
            <p className="eyebrow text-accent">
              {lang === "uk" ? "Напрямки догляду" : "Shop by Category"}
            </p>
            <h2 className="mt-2 sb-section-title-large font-bold uppercase text-ink">
              {lang === "uk" ? (
                <>
                  Оберіть свій
                  <br />
                  догляд
                </>
              ) : (
                <>
                  Choose your
                  <br />
                  ritual
                </>
              )}
            </h2>

            {/* 2. Stone Composition (stone spans ~88% of viewport width; swipe left/right to switch) */}
            <div
              onTouchStart={handleCareTouchStart}
              onTouchEnd={handleCareTouchEnd}
              className="relative -mx-5 mt-5 aspect-[1080/941] select-none overflow-hidden sm:-mx-8"
            >
              {careCategories.map((cat) => {
                const isActive = cat.key === activeCare.key;
                return (
                  <img
                    key={cat.key}
                    src={assetPath(cat.mobileImage)}
                    srcSet={imageSrcSet(assetPath(cat.mobileImage))}
                    sizes="100vw"
                    alt={cat.desktopLabel[lang]}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-[var(--motion-showcase)] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive ? "opacity-100" : "opacity-0"
                    }`}
                  />
                );
              })}
              {/* Soft edge dissolves so stone blends 100% seamlessly into #F6F0E9 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#F6F0E9] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#F6F0E9] to-transparent"
              />
            </div>

            {/* 3. Horizontal Category Switchers */}
            <div
              role="tablist"
              aria-label={lang === "uk" ? "Напрямки догляду" : "Shop by Category"}
              className="mt-3 flex items-center justify-around border-b border-ink/10 pb-0"
            >
              {careCategories.map((cat) => {
                const isActive = cat.key === activeCare.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    {...careTabs.getTabProps(cat.key)}
                    onClick={() => setActiveCareKey(cat.key)}
                    className={`relative px-3 py-3 sb-lead transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] ${
                      isActive
                        ? "font-semibold text-ink"
                        : "font-normal text-ink-soft hover:text-ink"
                    }`}
                  >
                    <span>{cat.mobileTab[lang]}</span>
                    {isActive && (
                      <motion.span
                        layoutId="care-mobile-tab-indicator"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-x-1 -bottom-px h-[2.5px] bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* 4. Dynamic Primary Category CTA */}
            <div {...careTabs.panelProps}>
            <ButtonLink
              href={activeCare.href}
              variant="primary"
              size="lg"
              fullWidth
              iconRight={ArrowRight}
              className="mt-6"
            >
              {activeCare.mobileCta[lang]}
            </ButtonLink>
            </div>

            {/* 5. Secondary Full Catalog Link */}
            <div className="mt-5 flex justify-center">
              <Link
                href="/catalog"
                className="group inline-flex items-center gap-1.5 py-1 sb-body font-medium text-ink transition-colors hover:text-accent"
              >
                <span>{lang === "uk" ? "Увесь каталог" : "Full Catalog"}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* DESKTOP VERSION (>= lg): Unified .sb-container 40/60 Composition (products sit close to the menu with zero double whitespace) */}
        <div className="sb-container relative hidden lg:block">
          <div className="grid h-[540px] grid-cols-[minmax(0,40%)_minmax(0,60%)] items-center gap-8 xl:h-[620px] xl:gap-12 2xl:h-[700px]">
            {/* Left Editorial Interactive Column */}
            <div className="relative z-10 w-full max-w-[490px] py-10">
                <p className="eyebrow text-accent">
                  {lang === "uk" ? "Напрямки догляду" : "Shop by Category"}
                </p>

                <h2 className="mt-3 sb-section-title-large font-bold uppercase text-ink">
                  {lang === "uk" ? (
                    <>
                      Оберіть свій
                      <br />
                      догляд
                    </>
                  ) : (
                    <>
                      Choose your
                      <br />
                      ritual
                    </>
                  )}
                </h2>

                {/* Interactive 01 / 02 / 03 Rows */}
                <div className="mt-8 flex flex-col xl:mt-10">
                  {careCategories.map((cat) => {
                    const isActive = cat.key === activeCare.key;
                    return (
                      <Link
                        key={cat.key}
                        href={cat.href}
                        onMouseEnter={() => setActiveCareKey(cat.key)}
                        onFocus={() => setActiveCareKey(cat.key)}
                        className="group relative flex items-center justify-between py-4 transition-colors xl:py-[18px]"
                      >
                        <div className="flex items-baseline gap-6 xl:gap-7">
                          <span
                            className={`sb-body font-semibold tracking-[0.12em] tabular-nums transition-colors ${
                              isActive
                                ? "text-ink"
                                : "text-muted group-hover:text-ink"
                            }`}
                          >
                            {cat.num}
                          </span>
                          <span
                            className={`font-display text-[1.65rem] leading-none transition-colors xl:text-[1.95rem] ${
                              isActive
                                ? "font-semibold text-ink"
                                : "font-normal text-ink-soft group-hover:text-ink"
                            }`}
                          >
                            {cat.desktopLabel[lang]}
                          </span>
                        </div>

                        <ArrowUpRight
                          className={`h-5 w-5 transition-all duration-[var(--motion-medium)] xl:h-6 xl:w-6 ${
                            isActive
                              ? "translate-x-0.5 -translate-y-0.5 text-accent"
                              : "text-ink/38 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                          }`}
                          strokeWidth={1.75}
                        />

                        {/* Active accent rule directly below the active item */}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left transition-all duration-[var(--motion-medium)] ${
                            isActive
                              ? "scale-x-100 bg-accent opacity-100"
                              : "scale-x-0 bg-ink/15 opacity-0"
                          }`}
                        />
                      </Link>
                    );
                  })}
                </div>

                {/* Bottom Full Catalog Link */}
                <div className="mt-8 xl:mt-10">
                  <Link
                    href="/catalog"
                    className="group inline-flex items-center gap-3 sb-body font-bold tracking-[0.18em] text-ink uppercase transition-colors hover:text-accent"
                  >
                    <span>{lang === "uk" ? "Увесь каталог" : "Full Catalog"}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-[var(--motion-medium)] group-hover:translate-x-1.5 xl:h-5 xl:w-5"
                      strokeWidth={2}
                    />
                  </Link>
                </div>
            </div>

            {/* Right Column: Centered Stone-Cropped Composition (pulls products ~10% closer to menu, zero dead gap) */}
            <div className="pointer-events-none relative h-[calc(100%-32px)] w-full overflow-hidden">
              {careCategories.map((cat) => {
                const isActive = cat.key === activeCare.key;
                return (
                  <img
                    key={cat.key}
                    src={assetPath(cat.mobileImage)}
                    srcSet={imageSrcSet(assetPath(cat.mobileImage))}
                    sizes="(min-width: 1024px) 34vw, 92vw"
                    alt={cat.desktopLabel[lang]}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className={`pointer-events-none absolute inset-0 h-full w-full object-contain object-center will-change-[opacity] transition-opacity duration-[var(--motion-showcase)] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive ? "opacity-100" : "opacity-0"
                    }`}
                  />
                );
              })}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#F6F0E9] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#F6F0E9] to-transparent"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== ACT 3 (V2): DARK OBSIDIAN CINEMA SPOTLIGHT — ICE-BLOOM.MP4 ==================== */}
      <section
        data-theme="dark"
        data-header-theme="navy"
        className="relative overflow-hidden border-t border-pearl/10 bg-ink py-10 text-pearl [contain:layout_paint] sm:py-14 lg:py-[var(--sb-section-editorial)]"
      >
        <div className="sb-container relative grid items-center gap-6 lg:grid-cols-12 lg:gap-16">
          {/* Left: Portrait Video Canvas (zero borders/shadows, pure 90° cinema frame) */}
          <div className="mx-auto w-full max-w-[440px] lg:col-span-6 lg:max-w-[540px]">
            <ParallaxMedia className="aspect-[4/5] w-full rounded-none bg-ink">
              <LazyLoopVideo
                className="h-full w-full object-cover"
                poster={imageVariant("/assets/hero/ice-bloom-poster.jpg", 1100)}
                src={assetPath("/assets/hero/ice-bloom.mp4")}
              />
            </ParallaxMedia>
          </div>

          {/* Right: Sensory Editorial Spotlight (distinct from INCI accordion — focuses on texture & ritual feel) */}
          <Reveal className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow border-l-2 border-accent pl-3 text-accent">
                {lang === "uk" ? "Флагман у русі · Хіт №1" : "Flagship in Motion · No. 1 Hit"}
              </span>
              <span className="inline-flex items-center gap-1.5 sb-label font-semibold text-pearl/75">
                <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                4.95 · 131 {t("pdp.reviewsLabel")}
              </span>
            </div>

            <h2 className="mt-[var(--sb-heading-gap)] sb-section-title font-bold uppercase text-pearl">
              {lang === "uk"
                ? "Гель-сироватка «Дотик шовку»"
                : "Silk Touch Hydrating Gel Serum"}
            </h2>

            <p className="mt-[var(--sb-description-gap)] max-w-xl sb-lead text-pearl/78">
              {lang === "uk"
                ? "Кришталевий гель, який тане при контакті зі шкірою за 5 секунд, миттєво прибирає стягнутість і залишає оксамитовий фініш без краплі липкості."
                : "A crystal-clear gel that melts on contact in 5 seconds, erases tightness immediately, and leaves a velvety finish with zero tackiness."}
            </p>

            {/* 3 Sensory Ritual Notes (zero duplication with Act 5 INCI accordion) */}
            <div className="mt-5 divide-y divide-pearl/12 border-y border-pearl/12 lg:mt-8">
              {(lang === "uk"
                ? [
                    {
                      n: "01",
                      title: "Миттєве вбирання за 5 секунд",
                      sub: "Невагома водно-гелева текстура без плівки та жирного блиску",
                    },
                    {
                      n: "02",
                      title: "Шовкова база під макіяж",
                      sub: "Тон лягає рівно й не скочується протягом усього дня",
                    },
                    {
                      n: "03",
                      title: "Комфорт для чутливої шкіри",
                      sub: "Без спирту, силіконів, мінеральних олій та агресивних ароматизаторів",
                    },
                  ]
                : [
                    {
                      n: "01",
                      title: "Absorbs in 5 Seconds",
                      sub: "Weightless water-gel texture with zero film or greasy shine",
                    },
                    {
                      n: "02",
                      title: "Silky Makeup Canvas",
                      sub: "Foundation glides evenly without pilling all day long",
                    },
                    {
                      n: "03",
                      title: "Sensitive-Skin Comfort",
                      sub: "Zero alcohol, silicones, mineral oils, or harsh fragrance",
                    },
                  ]
              ).map((row) => (
                <div key={row.n} className="flex items-start gap-4 py-2.5 lg:py-4">
                  <span className="mt-0.5 sb-label font-bold tracking-[0.16em] text-accent">
                    {row.n}
                  </span>
                  <div>
                    <p className="font-display sb-lead font-semibold text-pearl">
                      {row.title}
                    </p>
                    <p className="mt-0.5 sb-body-secondary text-pearl/70">
                      {row.sub}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Instant Buy + Explore (wraps cleanly on 1024px so primary CTA stays single-line 54px) */}
            {(() => {
              const serumProduct = resolveProduct("serum-gel");
              const serumPrice =
                serumProduct?.variants[0]?.price ?? serumProduct?.price;
              return (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-3 lg:mt-9">
                  <Button
                    variant="inverse"
                    size="lg"
                    iconLeft={BoutiqueBagIcon}
                    onClick={() => {
                      addProductToCart("serum-gel", 1, 0);
                      openOverlay("cart");
                    }}
                    className="shrink-0 whitespace-nowrap"
                  >
                    {lang === "uk" ? "Додати у кошик" : "Add to Bag"}
                    {typeof serumPrice === "number"
                      ? ` · ${formatPrice(serumPrice, lang)}`
                      : ""}
                  </Button>

                  <ButtonLink
                    href="/product/serum-gel"
                    variant="link"
                    iconRight={ArrowRight}
                    className="shrink-0 whitespace-nowrap text-pearl/85 hover:text-accent"
                  >
                    {lang === "uk" ? "Детальніше про формулу" : "Explore formula"}
                  </ButtonLink>
                </div>
              );
            })()}
          </Reveal>
        </div>
      </section>

      {/* ==================== ACT 4: ASYMMETRIC EDITORIAL RITUAL + CURATED SETS BENTO ==================== */}
      <section
        id="ritual-finder"
        data-theme="light"
        data-header-theme="parchment"
        className="relative z-10 border-t border-line bg-parchment shadow-[0_24px_48px_-12px_rgba(14,22,30,0.18)]"
      >
        <div className="sb-container sb-section-standard">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10 xl:gap-12">
            {/* LEFT EDITORIAL COLUMN (4 cols): Unified vertically centered block (zero giant gap before CTA) */}
            <div className="flex flex-col justify-center lg:col-span-4 lg:py-2">
              <div>
                <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
                  <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
                  <span>
                    {lang === "uk" ? "Персональний догляд" : "Personal Care"}
                  </span>
                </p>

                <h2 className="mt-[var(--sb-heading-gap)] sb-section-title font-bold text-ink uppercase">
                  {lang === "uk"
                    ? "Не знаєте, з чого почати?"
                    : "Unsure Where to Begin?"}
                </h2>

                <p className="mt-[var(--sb-description-gap)] sb-lead text-ink-soft/85">
                  {lang === "uk"
                    ? "Пройдіть 4-кроковий підбір догляду за 30 секунд — або оберіть готовий збалансований набір зі знижкою −10%."
                    : "Take our 30-second 4-step consultation — or choose a ready-made balanced ritual set with −10% off."}
                </p>
              </div>

              <div className="mt-[var(--sb-action-gap)] flex flex-col items-start gap-4">
                <ButtonLink
                  href="/quiz"
                  variant="primary"
                  size="lg"
                  iconLeft={Sparkles}
                  iconRight={ArrowRight}
                  className="w-full sm:w-auto lg:w-full"
                >
                  {lang === "uk"
                    ? "Пройти підбір за 30 с"
                    : "Start 30-Sec Ritual Finder"}
                </ButtonLink>

                <Link
                  href="/catalog?category=sets"
                  className="group inline-flex items-center gap-1.5 py-1 sb-label font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:text-accent"
                >
                  <span className="border-b border-ink/35 pb-0.5 transition-colors group-hover:border-accent">
                    {lang === "uk" ? "Усі набори" : "Explore All Sets"}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>

            {/* RIGHT ASYMMETRIC BENTO GRID (8 cols on desktop; horizontal swipe carousel on mobile) */}
            <div className="lg:col-span-8">
              {/* Mobile Swipe Carousel (< md) */}
              <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 scroll-pl-5 sm:-mx-8 sm:px-8 sm:scroll-pl-8 md:hidden">
                {BUNDLES.map((bundle) => (
                  <article
                    key={bundle.id}
                    className="group relative flex aspect-[4/5] w-[82%] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-none bg-espresso sm:w-[62%]"
                  >
                    <Link
                      href="/catalog?category=sets"
                      aria-label={bundle.name[lang]}
                      draggable={false}
                      className="absolute inset-0 z-10"
                    />
                    <img
                      src={bundle.image}
                      srcSet={imageSrcSet(bundle.image)}
                      sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, 92vw"
                      alt={bundle.name[lang]}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-ink/50 to-transparent" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-ink/95 via-ink/70 to-transparent" />

                    <div className="pointer-events-none relative z-20 p-4">
                      <span className="border-l-2 border-aqua bg-ink/95 px-2.5 py-1.5 text-(length:--sb-font-micro) leading-none font-bold tracking-[0.15em] text-aqua uppercase">
                        {bundle.badge[lang]}
                      </span>
                    </div>

                    <div className="pointer-events-none relative z-20 mt-auto p-4">
                      <h3 className="sb-card-title font-bold text-pearl">
                        {bundle.name[lang]}
                      </h3>
                      <p className="mt-1 line-clamp-2 sb-body-secondary text-pearl/82">
                        {bundle.subtitle[lang]}
                      </p>
                      <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-pearl/15 pt-3">
                        <div className="flex items-baseline gap-2 leading-none">
                          <span className="sb-product-price font-display font-bold text-pearl tabular-nums">
                            <Price value={bundle.bundlePrice} lang={lang} />
                          </span>
                          <span className="sb-meta text-pearl/55 line-through tabular-nums">
                            <Price value={bundle.originalPrice} lang={lang} />
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            addBundleToCart(bundle.id);
                            openOverlay("cart");
                          }}
                          aria-label={`${t("common.addToCart")}: ${bundle.name[lang]}`}
                          className="btn-tactile pointer-events-auto inline-flex h-10 items-center justify-center gap-1.5 bg-aqua px-3.5 sb-label font-bold tracking-[0.12em] text-ink uppercase hover:bg-pearl"
                        >
                          <BoutiqueBagIcon className="h-3.5 w-3.5" strokeWidth={1.9} />
                          <span>{lang === "uk" ? "У кошик" : "Add"}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Asymmetric Magazine Bento (md+): 1 Tall Hero Feature (7 cols) + 2 Stacked Editorial Cards (5 cols) */}
              <div className="hidden md:grid md:grid-cols-12 md:gap-4 lg:gap-5">
                {BUNDLES[0] && (
                  <article className="group relative flex min-h-[520px] flex-col justify-between overflow-hidden rounded-none bg-espresso md:col-span-7 md:row-span-2 lg:min-h-[560px]">
                    <Link
                      href="/catalog?category=sets"
                      aria-label={BUNDLES[0].name[lang]}
                      draggable={false}
                      className="absolute inset-0 z-10"
                    />
                    <img
                      src={BUNDLES[0].image}
                      srcSet={imageSrcSet(BUNDLES[0].image)}
                      sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, 92vw"
                      alt={BUNDLES[0].name[lang]}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-[var(--motion-cinematic)] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink/50 via-ink/15 to-transparent" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[54%] bg-gradient-to-t from-ink/95 via-ink/68 to-transparent" />

                    <div className="pointer-events-none relative z-20 p-5 lg:p-6">
                      <span className="border-l-2 border-aqua bg-ink/95 px-3 py-1.5 sb-label font-bold tracking-[0.16em] text-aqua uppercase">
                        {BUNDLES[0].badge[lang]}
                      </span>
                    </div>

                    <div className="pointer-events-none relative z-20 mt-auto p-5 lg:p-6">
                      <p className="sb-label font-semibold tracking-[0.16em] text-aqua uppercase">
                        {lang === "uk" ? "Готовий набір" : "Curated Set"}
                      </p>
                      <h3 className="mt-1 sb-card-title font-bold text-pearl">
                        {BUNDLES[0].name[lang]}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 sb-body-secondary text-pearl/82">
                        {BUNDLES[0].subtitle[lang]}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-pearl/15 pt-4">
                        <div className="flex items-baseline gap-2.5 leading-none">
                          <span className="sb-product-price font-display font-bold text-pearl tabular-nums">
                            <Price value={BUNDLES[0].bundlePrice} lang={lang} />
                          </span>
                          <span className="sb-meta text-pearl/55 line-through tabular-nums">
                            <Price value={BUNDLES[0].originalPrice} lang={lang} />
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            addBundleToCart(BUNDLES[0].id);
                            openOverlay("cart");
                          }}
                          aria-label={`${t("common.addToCart")}: ${BUNDLES[0].name[lang]}`}
                          className="btn-tactile pointer-events-auto inline-flex h-10 items-center justify-center gap-2 bg-aqua px-4 sb-label font-bold tracking-[0.12em] text-ink uppercase transition-colors hover:bg-pearl"
                        >
                          <BoutiqueBagIcon className="h-3.5 w-3.5" strokeWidth={1.9} />
                          <span>{lang === "uk" ? "У кошик" : "Add"}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                )}

                {BUNDLES.slice(1, 3).map((bundle) => (
                  <article
                    key={bundle.id}
                    className="group relative flex min-h-[250px] flex-col justify-between overflow-hidden rounded-none bg-espresso md:col-span-5 lg:min-h-[270px]"
                  >
                    <Link
                      href="/catalog?category=sets"
                      aria-label={bundle.name[lang]}
                      draggable={false}
                      className="absolute inset-0 z-10"
                    />
                    <img
                      src={bundle.image}
                      srcSet={imageSrcSet(bundle.image)}
                      sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, 92vw"
                      alt={bundle.name[lang]}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-[var(--motion-cinematic)] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-ink/50 to-transparent" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-ink/95 via-ink/72 to-transparent" />

                    <div className="pointer-events-none relative z-20 p-3.5 lg:p-4">
                      <Badge variant="hit">{bundle.badge[lang]}</Badge>
                    </div>

                    <div className="pointer-events-none relative z-20 mt-auto p-3.5 lg:p-4">
                      <h3 className="sb-card-title font-bold text-pearl">
                        {bundle.name[lang]}
                      </h3>
                      <p className="mt-1 line-clamp-3 sb-body-secondary text-pearl/82 xl:line-clamp-2">
                        {bundle.subtitle[lang]}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-pearl/15 pt-2.5">
                        <div className="flex items-baseline gap-2 leading-none">
                          <span className="sb-product-price font-display font-bold text-pearl tabular-nums">
                            <Price value={bundle.bundlePrice} lang={lang} />
                          </span>
                          <span className="sb-meta text-pearl/55 line-through tabular-nums">
                            <Price value={bundle.originalPrice} lang={lang} />
                          </span>
                        </div>

                        <IconButton
                          variant="accent"
                          size="md"
                          icon={Plus}
                          iconStrokeWidth={2}
                          onClick={() => {
                            addBundleToCart(bundle.id);
                            openOverlay("cart");
                          }}
                          aria-label={`${t("common.addToCart")}: ${bundle.name[lang]}`}
                          className="pointer-events-auto"
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== ACT 5A (V2): TRUE VIEWPORT-LOCKED WORKSHOP APERTURE ==================== */}
      <LabParallaxStage lang={lang} atelierCta={t("home.atelierCta")} />

      {/* ==================== ACT 5B + 5C (V2): PARCHMENT CURTAIN GLIDING OVER LOCKED WORKSHOP BACKDROP ==================== */}
      <section
        data-theme="light"
        data-header-theme="parchment"
        className="sb-section-editorial relative z-10 border-t border-line bg-parchment shadow-[0_-24px_48px_-12px_rgba(14,22,30,0.22)]"
      >
        <div className="sb-container">
          {/* 5B: Interactive Laboratory Editorial Showcase (borderless tabs + live photo dossier) */}
          {(() => {
            const activeItem =
              INCI_ACCORDION.find((item) => item.key === openActiveKey) ?? INCI_ACCORDION[0];
            const linkedProducts = activeItem.productIds
              .map(getProductById)
              .filter((p): p is NonNullable<typeof p> => Boolean(p));
            const visualSrc = activeItem.image
              ? assetPath(activeItem.image)
              : (linkedProducts[0]?.image ?? assetPath("/assets/editorial/journal-actives.jpg"));

            return (
              <div>
                {/* Editorial Header Row */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
                  <div className="max-w-2xl">
                    <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
                      <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
                      <span>{t("home.activesEyebrow")}</span>
                    </p>
                    <h2 className="mt-[var(--sb-heading-gap)] sb-section-title font-bold text-ink uppercase">
                      {lang === "uk"
                        ? "Анатомія формул: прозорий INCI"
                        : "Formula Anatomy: Honest INCI"}
                    </h2>
                  </div>

                  <p className="max-w-md sb-body text-ink-soft/85 lg:pb-1 lg:text-right">
                    {lang === "uk"
                      ? "Жодних порожніх обіцянок — лише робочі концентрації чистих активів, відібраних сертифікованим технологом."
                      : "Zero filler claims—only effective concentrations of clean botanical actives chosen by a certified technologist."}
                  </p>
                </div>

                {/* Borderless Horizontal Active Tabs (matching Catalog & Journal rhythm) */}
                <div
                  role="tablist"
                  aria-label={t("home.activesEyebrow")}
                  className="no-scrollbar -mx-4 mt-8 flex items-center gap-6 overflow-x-auto px-4 sm:mx-0 sm:gap-8 sm:px-0 lg:mt-10 lg:gap-11"
                >
                  {INCI_ACCORDION.map((item) => {
                    const isSelected = item.key === activeItem.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        {...activesTabs.getTabProps(item.key)}
                        onClick={() => setOpenActiveKey(item.key)}
                        className={`relative shrink-0 pb-3 text-left transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] ${
                          isSelected ? "text-ink" : "text-muted hover:text-ink"
                        }`}
                      >
                        <span className="inline-flex items-baseline gap-2">
                          <span
                            className={`sb-label font-bold tracking-[0.14em] tabular-nums transition-colors ${
                              isSelected ? "text-accent" : "text-muted"
                            }`}
                          >
                            {item.num}
                          </span>
                          <span className="sb-label font-bold tracking-[0.13em] uppercase">
                            {item.shortLabel[lang]}
                          </span>
                        </span>
                        {isSelected && (
                          <motion.span
                            layoutId="home-inci-active-tab"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                            className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Live Editorial Spread: Left Photography + Right Laboratory Dossier */}
                <div
                  {...activesTabs.panelProps}
                  className="mt-6 grid grid-cols-1 items-stretch gap-5 lg:mt-8 lg:grid-cols-12 lg:gap-6"
                >
                  {/* Left: Crossfading Active / Formula Visual */}
                  <div className="relative aspect-[4/3] overflow-hidden rounded-none bg-espresso sm:aspect-[16/10] lg:col-span-5 lg:aspect-auto lg:min-h-[430px]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activeItem.key}
                        src={visualSrc}
                        srcSet={imageSrcSet(visualSrc)}
                        sizes="(min-width: 1024px) 50vw, 92vw"
                        alt={activeItem.name[lang]}
                        initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.42, ease: LUXURY_EASE }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </AnimatePresence>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent" />
                    <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2.5 border-l-2 border-aqua bg-ink/90 px-3 py-1.5 backdrop-blur-xs">
                      <span className="sb-label font-bold tracking-[0.15em] text-aqua tabular-nums">
                        {activeItem.num}
                      </span>
                      <span className="sb-label font-semibold tracking-[0.12em] text-pearl uppercase">
                        {activeItem.role[lang]}
                      </span>
                    </div>
                  </div>

                  {/* Right: Tactile Ivory Dossier + Photo-First Product Cards */}
                  <div className="flex flex-col justify-between bg-ivory/75 p-6 sm:p-8 lg:col-span-7 lg:p-10 xl:p-12">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeItem.key}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.3, ease: LUXURY_EASE }}
                        className="flex h-full flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="sb-label font-bold tracking-[0.16em] text-accent uppercase">
                              {activeItem.role[lang]}
                            </span>
                            <span aria-hidden="true" className="font-display text-3xl leading-none font-light text-ink/20 tabular-nums lg:text-4xl">
                              {activeItem.num}
                            </span>
                          </div>

                          <h3 className="mt-3 sb-subsection-title font-bold text-ink">
                            {activeItem.name[lang]}
                          </h3>

                          <p className="mt-4 max-w-xl sb-body text-ink-soft">
                            {activeItem.desc[lang]}
                          </p>
                        </div>

                        <div className="@container mt-8 border-t border-line/80 pt-6">
                          <p className="sb-label font-bold tracking-[0.16em] text-muted uppercase">
                            {lang === "uk" ? "У складі формул" : "Featured in Formulas"}
                          </p>

                          <div className="mt-3.5 grid grid-cols-1 gap-3 @[560px]:grid-cols-2">
                            {linkedProducts.map((p) => (
                              <div
                                key={p.id}
                                data-active-formula-card={p.id}
                                className="group flex items-center gap-2 rounded-none bg-surface p-2 @[360px]:gap-3.5 @[360px]:p-2.5 @[360px]:pr-3.5 transition-colors hover:bg-paper"
                              >
                                <Link
                                  href={`/product/${p.id}`}
                                  className="relative h-11 w-11 shrink-0 @[360px]:h-16 @[360px]:w-16 overflow-hidden bg-espresso"
                                >
                                  <img
                                    loading="lazy"
                                    decoding="async"
                                    src={p.image}
                                    srcSet={imageSrcSet(p.image)}
                                    sizes="64px"
                                    alt={p.name[lang]}
                                    className="h-full w-full object-cover transition-transform duration-[var(--motion-showcase)] group-hover:scale-105"
                                  />
                                </Link>

                                <div className="min-w-0 flex-1">
                                  <Link
                                    href={`/product/${p.id}`}
                                    className="line-clamp-2 font-display sb-body-secondary font-semibold text-ink transition-colors hover:text-accent"
                                  >
                                    {p.line ? p.line[lang] : p.name[lang]}
                                  </Link>
                                  <p className="mt-0.5 whitespace-nowrap sb-label font-medium text-muted tabular-nums">
                                    <Price value={p.price} lang={lang} />
                                  </p>
                                </div>

                                <IconButton
                                  variant="solid"
                                  size="md"
                                  icon={Plus}
                                  iconStrokeWidth={2}
                                  onClick={() => {
                                    addProductToCart(p.id, 1, 0);
                                    openOverlay("cart");
                                  }}
                                  aria-label={`${t("common.addToCart")}: ${p.name[lang]}`}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 5C: Visual-Forward Community Reviews (with real product photography) */}
          <div className="sb-section-divider border-t border-line">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end lg:gap-4">
              <div>
                <p className="eyebrow text-accent">{t("home.reviewsEyebrow")}</p>
                <h2 className="mt-[var(--sb-heading-gap)] sb-section-title-compact font-bold uppercase text-ink">
                  {t("home.reviewsTitle")}
                </h2>
              </div>
              <ButtonLink
                href="https://www.instagram.com/sb.cosm/"
                external
                variant="secondary"
                size="sm"
                iconLeft={InstagramIcon}
                iconRight={ArrowUpRight}
              >
                @sb.cosm
              </ButtonLink>
            </div>

            {/* Mobile: 1-card full-width swipe deck with bottom progress bar (matching Act 2) */}
            <div className="-mx-4 mt-7 sm:-mx-8 lg:hidden">
              <MobileSwipeDeck
                items={CLIENT_REVIEWS}
                getKey={(rev) => rev.id}
                resetKey={`reviews-${lang}`}
                theme="light"
                renderItem={(rev) => {
                  const reviewedProduct = getProductById(rev.productId);
                  return (
                    <div className="flex w-full flex-col bg-transparent">
                      {reviewedProduct && (
                        <Link
                          href={`/product/${rev.productId}`}
                          className="group relative block aspect-[16/10] w-full overflow-hidden bg-espresso"
                        >
                          <img
                            loading="lazy"
                            decoding="async"
                            src={reviewedProduct.image}
                            srcSet={imageSrcSet(reviewedProduct.image)}
                            sizes="(min-width: 1024px) 34vw, 92vw"
                            alt={rev.productName[lang]}
                            className="h-full w-full object-cover transition-transform duration-[var(--motion-showcase)] group-hover:scale-[1.04]"
                          />
                          <span className="absolute bottom-2 left-2 bg-ink/90 px-2.5 py-1 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase">
                            {reviewedProduct.line ? reviewedProduct.line[lang] : rev.productName[lang]}
                          </span>
                        </Link>
                      )}

                      <div className="flex flex-1 flex-col pt-4">
                        <div className="flex items-center gap-0.5 text-accent">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                        <p className="mt-3 min-h-[72px] sb-body text-ink-soft">
                          «{rev.text[lang]}»
                        </p>
                        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 sb-label font-semibold text-ink">
                          <span>{rev.author[lang]}</span>
                          <span className="text-accent">{rev.city[lang]}</span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
            </div>

            {/* Desktop: 4-Col Open-Canvas Grid */}
            <div className="mt-7 hidden gap-[var(--sb-grid-gap)] lg:grid lg:grid-cols-4">
              {CLIENT_REVIEWS.map((rev) => {
                const reviewedProduct = getProductById(rev.productId);
                return (
                  <div
                    key={rev.id}
                    className="flex flex-col bg-transparent"
                  >
                    {reviewedProduct && (
                      <Link
                        href={`/product/${rev.productId}`}
                        className="group relative block aspect-[16/10] w-full overflow-hidden bg-espresso"
                      >
                        <img
                          loading="lazy"
                          decoding="async"
                          src={reviewedProduct.image}
                          srcSet={imageSrcSet(reviewedProduct.image)}
                          sizes="(min-width: 1024px) 34vw, 92vw"
                          alt={rev.productName[lang]}
                          className="h-full w-full object-cover transition-transform duration-[var(--motion-showcase)] group-hover:scale-[1.04]"
                        />
                        <span className="absolute bottom-2 left-2 bg-ink/90 px-2.5 py-1 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase">
                          {reviewedProduct.line ? reviewedProduct.line[lang] : rev.productName[lang]}
                        </span>
                      </Link>
                    )}

                    <div className="flex flex-1 flex-col pt-4">
                      <div className="flex items-center gap-0.5 text-accent">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <p className="mt-3 flex-1 sb-body text-ink-soft">
                        «{rev.text[lang]}»
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 sb-label font-semibold text-ink">
                        <span>{rev.author[lang]}</span>
                        <span className="text-accent">{rev.city[lang]}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
