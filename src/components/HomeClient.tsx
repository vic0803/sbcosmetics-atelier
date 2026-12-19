"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Instagram,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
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
import { Price } from "./Price";

type ShowcaseTab = "hits" | "face" | "body-hair" | "sets";

// Dark-navy floating packshots used ONLY inside the homepage "#signature-formulas" dark carousel
// (catalog and PDP keep their warm light-parchment studio galleries untouched)
const HOME_SHOWCASE_DARK_IMAGES: Record<string, string> = {
  "serum-gel": "/assets/products/serum-gel-dark.jpg",
  "eye-cream": "/assets/products/eye-cream-dark.jpg",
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
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    }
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
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto scroll-smooth"
      >
        {items.map((item, idx) => (
          <div
            key={getKey(item)}
            ref={(node) => {
              slideRefs.current[idx] = node;
            }}
            data-slide-idx={idx}
            className="h-full w-full shrink-0 snap-center px-4 sm:px-8"
          >
            {renderItem(item, idx)}
          </div>
        ))}
      </div>

      {/* Minimalist swipe progress bar (expanding bronze line + subtle dots) */}
      {items.length > 1 && (
        <div
          className="mt-4 flex shrink-0 items-center justify-center gap-1 px-4"
          aria-label="Swipe progress"
        >
          {items.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={getKey(item)}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Slide ${idx + 1} of ${items.length}`}
                aria-current={isActive ? "true" : undefined}
                className="flex h-6 min-w-[22px] items-center justify-center px-1"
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
  const prefersReducedMotion = useReducedMotion();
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
          alt="Sophie Bilynska Lviv botanical laboratory"
          style={prefersReducedMotion ? undefined : { scale: bgScale }}
          className="h-full w-full object-cover will-change-transform"
        />
        <div className="pointer-events-none absolute inset-0 bg-ink/58" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/82 via-ink/30 to-ink/52" />
      </div>

      {/* LAYER 1: Scrolling foreground quote & floating product inset */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1440px] items-center gap-8 px-4 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-12">
        {/* Left: Editorial Manifesto Quote */}
        <div className="lg:col-span-7">
          <p className="border-l-2 border-accent pl-3 text-xs font-bold tracking-[0.2em] text-accent uppercase">
            {lang === "uk" ? "За лаштунками лабораторії · Львів" : "Behind the Lviv Lab"}
          </p>
          <blockquote className="mt-4 font-display text-2xl leading-[1.1] font-semibold text-pearl sm:text-4xl lg:mt-5 lg:text-5xl xl:text-[3.2rem]">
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
              alt={lang === "uk" ? "Малі партії ательє Sophie Bilynska" : "Sophie Bilynska small-batch formulas"}
              className="aspect-[16/10] w-full object-cover lg:aspect-[4/4]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/85 to-transparent" />
            <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between text-[10px] font-bold tracking-[0.18em] text-pearl/90 uppercase">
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
  const prefersReducedMotion = useReducedMotion();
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

  const [viewportMode, setViewportMode] = useState<"unknown" | "mobile" | "desktop">("unknown");
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    setViewportMode(mq.matches ? "desktop" : "mobile");
    const handler = (e: MediaQueryListEvent) =>
      setViewportMode(e.matches ? "desktop" : "mobile");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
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
  // Act 2: Inline category showcase tab
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>("hits");
  // Act 5: INCI accordion open key
  const [openActiveKey, setOpenActiveKey] = useState<string>("hyaluronic");

  const showcaseProducts = (() => {
    if (showcaseTab === "face") {
      return products.filter((p) => p.category === "face").slice(0, 5);
    }
    if (showcaseTab === "body-hair") {
      return products.filter((p) => p.category === "body" || p.category === "hair").slice(0, 5);
    }
    return products.filter((p) => p.badge === "bestseller").slice(0, 5);
  })();

  // Desktop carousel scroll state for Act 2 (1 card = 100%, 2 cards = 2 equal, 3-5 cards = 2 visible + scroll)
  const desktopCarouselRef = useRef<HTMLDivElement | null>(null);
  const desktopDragRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const [isDesktopDragging, setIsDesktopDragging] = useState(false);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [desktopSlideIdx, setDesktopSlideIdx] = useState(0);

  const activeDesktopCount = showcaseTab === "sets" ? BUNDLES.length : showcaseProducts.length;
  const desktopStepsCount = Math.max(1, activeDesktopCount - 1);
  const showDesktopControls = activeDesktopCount > 2;

  const syncDesktopCarouselControls = () => {
    const el = desktopCarouselRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(el.scrollLeft < maxScroll - 4);
    if (maxScroll > 0 && desktopStepsCount > 1) {
      const progress = el.scrollLeft / maxScroll;
      const idx = Math.round(progress * (desktopStepsCount - 1));
      const clamped = Math.max(0, Math.min(desktopStepsCount - 1, idx));
      setDesktopSlideIdx((prev) => (prev === clamped ? prev : clamped));
    } else {
      setDesktopSlideIdx(0);
    }
  };

  useEffect(() => {
    const el = desktopCarouselRef.current;
    setDesktopSlideIdx(0);
    if (!el) return;
    el.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    const raf = window.requestAnimationFrame(syncDesktopCarouselControls);
    const onResize = () => syncDesktopCarouselControls();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showcaseTab, lang, activeDesktopCount]);

  const scrollDesktopByOneCard = (direction: -1 | 1) => {
    const el = desktopCarouselRef.current;
    if (!el) return;
    const firstSlide = el.firstElementChild as HTMLElement | null;
    const gapPx = 24; // gap-6
    const step = firstSlide ? firstSlide.offsetWidth + gapPx : (el.clientWidth + gapPx) / 2;
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const scrollDesktopToStep = (stepIdx: number) => {
    const el = desktopCarouselRef.current;
    if (!el) return;
    const firstSlide = el.firstElementChild as HTMLElement | null;
    const gapPx = 24;
    const step = firstSlide ? firstSlide.offsetWidth + gapPx : (el.clientWidth + gapPx) / 2;
    el.scrollTo({ left: stepIdx * step, behavior: "smooth" });
  };

  const handleDesktopMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !showDesktopControls) return;
    const el = desktopCarouselRef.current;
    if (!el) return;
    desktopDragRef.current = {
      active: true,
      startX: e.pageX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDesktopDragging(true);
  };

  const handleDesktopMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const drag = desktopDragRef.current;
    if (!drag.active) return;
    const el = desktopCarouselRef.current;
    if (!el) return;
    const dx = e.pageX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
    }
    if (drag.moved) {
      e.preventDefault();
      el.scrollLeft = drag.startScrollLeft - dx * 1.15;
    }
  };

  const endDesktopMouseDrag = () => {
    if (!desktopDragRef.current.active) return;
    desktopDragRef.current.active = false;
    setIsDesktopDragging(false);
    syncDesktopCarouselControls();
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

  const tabs: { key: ShowcaseTab; label: LocalizedText }[] = [
    { key: "hits", label: { uk: "Усі хіти", en: "Top Hits" } },
    { key: "face", label: { uk: "Обличчя", en: "Face" } },
    { key: "body-hair", label: { uk: "Тіло та волосся", en: "Body & Hair" } },
    { key: "sets", label: { uk: "Набори", en: "Sets" } },
  ];

  const faceCount = products.filter((p) => p.category === "face").length;
  const bodyCount = products.filter((p) => p.category === "body").length;
  const hairCount = products.filter((p) => p.category === "hair").length;

  const bentoCategories = [
    {
      key: "face",
      href: "/catalog?category=face",
      title: { uk: "Для обличчя", en: "Face Care" },
      subtitle: {
        uk: "Сироватки, тоніки та щоденне зволоження",
        en: "Serums, toners & daily hydration",
      },
      count: {
        uk: `${faceCount} формул`,
        en: `${faceCount} formulas`,
      },
      image: "/assets/editorial/campaign-ritual.jpg",
      imgPos: "object-[50%_22%]",
      spanClass: "order-2 col-span-2 aspect-[4/3] lg:order-1 lg:col-span-6 lg:row-span-2 lg:aspect-auto",
      titleSize: "text-2xl sm:text-3xl lg:text-4xl",
    },
    {
      key: "body",
      href: "/catalog?category=body",
      title: { uk: "Для тіла", en: "Body Care" },
      subtitle: {
        uk: "Оксамитові креми та делікатне очищення",
        en: "Velvet creams & gentle cleansing",
      },
      count: {
        uk: `${bodyCount} засоби`,
        en: `${bodyCount} items`,
      },
      image: "/assets/products/body-cream.jpg",
      imgPos: "object-center",
      spanClass: "order-3 col-span-1 aspect-[4/5] lg:order-3 lg:col-span-3 lg:row-span-1 lg:aspect-auto",
      titleSize: "text-lg sm:text-xl lg:text-2xl",
    },
    {
      key: "hair",
      href: "/catalog?category=hair",
      title: { uk: "Для волосся", en: "Hair Care" },
      subtitle: {
        uk: "Твердий шампунь та ботанічний блиск",
        en: "Solid shampoo & botanical shine",
      },
      count: {
        uk: `${hairCount} засіб`,
        en: `${hairCount} item`,
      },
      image: "/assets/products/shampoo.jpg",
      imgPos: "object-center",
      spanClass: "order-4 col-span-1 aspect-[4/5] lg:order-4 lg:col-span-3 lg:row-span-1 lg:aspect-auto",
      titleSize: "text-lg sm:text-xl lg:text-2xl",
    },
  ];

  return (
    <div className="overflow-x-clip">
      {/* ==================== ACT 1: HERO — STICKY 100DVH PORTRAIT + LIVING-SKIN SCROLL RUNWAY ==================== */}
      <section
        ref={heroSectionRef}
        data-header-theme="hero"
        className="sticky top-0 z-0 h-[100lvh] min-h-[max(580px,100dvh)] overflow-hidden bg-paper lg:top-[min(0px,calc(100svh-680px))] lg:h-[100svh] lg:min-h-[680px]"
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
          {/* Copy Column: Mobile = centered eyebrow + left-edge title + centered CTAs; Desktop = flush-aligned to the "S" of SOPHIE BILYNSKA (lg: 32+32+10=74px, xl: 40+32+10=82px) */}
          <div className="pointer-events-auto relative z-10 flex h-full min-h-0 flex-col justify-between px-5 pb-[calc(74px+env(safe-area-inset-bottom,0px))] pt-[calc(100px+env(safe-area-inset-top,0px))] text-ink sm:px-8 lg:col-span-6 lg:items-start lg:pb-6 lg:pl-[74px] lg:pr-4 lg:pt-[112px] xl:pl-[82px] 2xl:pb-10 2xl:pt-[136px]">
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
                className="eyebrow inline-flex items-center justify-center gap-2 text-center text-[10px] text-ink/80"
              >
                <span className="h-[1.5px] w-5 bg-accent" />
                <span>
                  {lang === "uk"
                    ? "Еко-косметика ручної роботи · Львів"
                    : "Handmade Eco Cosmetics · Lviv"}
                </span>
              </motion.p>
            </motion.div>

            <div className="w-full max-w-[640px] lg:flex lg:h-full lg:flex-col lg:justify-between">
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
                    <span className="h-[1.5px] w-7 bg-accent" />
                    <span>
                      {lang === "uk"
                        ? "Еко-косметика ручної роботи · Львів"
                        : "Handmade Eco Cosmetics · Lviv"}
                    </span>
                  </motion.p>
                </motion.div>

                {/* Main Headline & Subtitle: compact 2-line centered poster lockup above CTA on mobile (face 100% open), 5-line editorial stack on desktop */}
                <motion.div style={heroTitleStyle}>
                  <h1
                    className={`font-display text-center text-[clamp(1.6rem,7vw,2.35rem)] leading-[1.08] font-bold uppercase lg:mt-4 lg:text-left lg:text-[clamp(3.4rem,min(6.8vw,9.4svh),9rem)] lg:leading-[0.96] ${
                      lang === "uk" ? "tracking-[0.02em] lg:tracking-[-0.005em]" : "tracking-[0.025em] lg:tracking-[-0.015em]"
                    }`}
                  >
                    {(() => {
                      const mobileLines =
                        lang === "uk"
                          ? ["Ніжність природи", "у кожному дотику"]
                          : ["Nature in every", "gentle touch"];

                      const desktopLines =
                        lang === "uk"
                          ? [
                              { text: "Ніжність", outline: false, tracking: "" },
                              { text: "природи", outline: false, tracking: "" },
                              { text: "у", outline: false, tracking: "" },
                              { text: "кожному", outline: true, tracking: "tracking-[0.045em]" },
                              { text: "дотику", outline: true, tracking: "tracking-[0.045em]" },
                            ]
                          : [
                              { text: "Nature", outline: false, tracking: "" },
                              { text: "in", outline: false, tracking: "" },
                              { text: "every", outline: false, tracking: "" },
                              { text: "gentle", outline: true, tracking: "tracking-[0.03em]" },
                              { text: "touch", outline: true, tracking: "tracking-[0.03em]" },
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

                          {/* Desktop: Classic 5-line architectural stack */}
                          <span className="hidden lg:block">
                            {desktopLines.map((line) => (
                              <span
                                key={`d-${lang}-${line.text}`}
                                className={`block ${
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

              {/* Bottom Hero Anchor: Primary CTA + Hairline + Quiet Proof Facts with exact symmetrical spacing above & below the line */}
              <div>
                <motion.div
                  style={heroCtaStyle}
                  className="mt-4 flex flex-col items-center gap-3 lg:mt-0 lg:flex-row lg:items-center lg:gap-6 lg:pb-4 xl:gap-8 2xl:pb-5"
                >
                  <div className="flex w-full justify-center lg:w-auto">
                    <Link
                      href="/catalog"
                      className="btn-tactile inline-flex min-h-[54px] w-full max-w-[300px] shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-none bg-ink px-7 py-3.5 text-[13.2px] font-bold tracking-[0.16em] text-surface uppercase shadow-lg hover:bg-accent hover:text-ink lg:min-h-[62px] lg:w-auto lg:max-w-none lg:px-8 lg:py-4 lg:text-[16px] xl:px-10"
                    >
                      <span>{lang === "uk" ? "Обрати догляд" : "Explore Collection"}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 lg:h-5 lg:w-5" strokeWidth={2.2} />
                    </Link>
                  </div>

                  <div className="flex justify-center">
                    <a
                      href="#ritual-finder"
                      className="group inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap py-1 text-[13.2px] font-bold tracking-[0.14em] text-pearl uppercase transition-colors hover:text-[#7CCBE0] lg:py-2 lg:text-[15.5px] lg:text-ink lg:hover:text-accent"
                    >
                      <Sparkles className="h-4 w-4 text-[#7CCBE0] lg:h-[18px] lg:w-[18px] lg:text-accent" strokeWidth={2} />
                      <span className="border-b border-pearl/55 pb-0.5 group-hover:border-[#7CCBE0] lg:border-ink/40 lg:group-hover:border-accent">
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
                    <span>16.5K @sb.cosm</span>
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
      <div className="relative z-10 isolate bg-[#f4efe8]">
      {/* ==================== ACT 2: BESTSELLERS — DEEP SLATE NAVY GALLERY ==================== */}
      <section
        id="signature-formulas"
        data-header-theme="navy"
        className="relative overflow-hidden border-t border-accent/20 bg-[#131F2A] pt-8 pb-10 text-pearl shadow-[0_-24px_48px_-12px_rgba(14,22,30,0.22)] sm:py-12 lg:py-20"
      >
        <div className="relative mx-auto w-full max-w-[1440px] lg:px-12">
          {/* DESKTOP TOP BAR: "ОБРАНО ВАМИ" (2x larger, left 1/3) aligned with Underline Filter Tabs (right 2/3) */}
          <div className="hidden lg:mb-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 xl:gap-12">
            <div className="lg:col-span-4">
              <p className="text-xl font-bold tracking-[0.14em] text-accent uppercase xl:text-2xl">
                {lang === "uk" ? "Обрано вами" : "Chosen by You"}
              </p>
            </div>

            <div className="lg:col-span-8">
              <div className="flex items-center gap-8">
                {tabs.map((tab) => {
                  const active = showcaseTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setShowcaseTab(tab.key)}
                      className={`relative pb-2 text-sm font-bold tracking-[0.15em] uppercase transition-colors xl:text-[15px] ${
                        active ? "text-pearl" : "text-pearl/55 hover:text-pearl"
                      }`}
                    >
                      <span>{tab.label[lang]}</span>
                      {active && (
                        <motion.span
                          layoutId="home-showcase-tab-desktop"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-x-0 bottom-0 h-[2px] rounded-none bg-accent"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* MOBILE HEADER: 2-line justified slogan tucked into the top scroll-in zone + "ОБРАНО ВАМИ" flush over "КУЛЬТОВІ" + Edge-to-Edge Title */}
          <div className="shrink-0 px-4 sm:px-8 lg:hidden">
            <p className="w-full text-[clamp(0.95rem,4.13vw,2.04rem)] leading-[1.3] font-normal tracking-[-0.015em] text-pearl/80">
              {lang === "uk" ? (
                <>
                  <span className="block w-full text-justify [text-align-last:justify]">
                    Формули, до яких повертаються з першого дотику. Чисті
                  </span>
                  <span className="block w-full text-justify [text-align-last:justify]">
                    ботанічні активи для природного сяйва шкіри щодня.
                  </span>
                </>
              ) : (
                <>
                  <span className="block w-full text-justify [text-align-last:justify]">
                    Formulas you return to from the very first touch. Pure
                  </span>
                  <span className="block w-full text-justify [text-align-last:justify]">
                    botanical actives for natural skin radiance every day.
                  </span>
                </>
              )}
            </p>

            <p className="mt-[30px] w-fit whitespace-nowrap text-[clamp(1.05rem,4.7vw,1.45rem)] leading-none font-bold tracking-[0.12em] text-accent uppercase">
              {lang === "uk" ? "Обрано вами" : "Chosen by You"}
            </p>
            <h2
              className={`mt-1 w-full whitespace-nowrap font-display leading-[0.96] font-bold tracking-[-0.02em] uppercase text-pearl ${
                lang === "en"
                  ? "text-[clamp(1.75rem,7.8vw,3.15rem)]"
                  : "text-[clamp(2.05rem,9.3vw,3.15rem)]"
              }`}
            >
              {t("home.bestsellersTitle")}
            </h2>

            <div className="mt-4 flex w-full items-center justify-between gap-2">
              {tabs.map((tab) => {
                const active = showcaseTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setShowcaseTab(tab.key)}
                    className={`relative pb-2.5 text-center text-[11px] leading-none font-bold tracking-[0.1em] uppercase whitespace-nowrap transition-colors focus:outline-none sm:text-xs ${
                      active ? "text-pearl" : "text-pearl/55 hover:text-pearl"
                    }`}
                  >
                    <span>{tab.label[lang]}</span>
                    {active && (
                      <motion.span
                        layoutId="home-showcase-tab-mobile"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-none bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* MAIN 2-COLUMN BODY (Desktop: Left 1/3 flush-top with Right 2/3 cards | Mobile: Editorial swipe card) */}
          <div className="mt-5 lg:mt-0 lg:grid lg:grid-cols-12 lg:items-start lg:gap-10 xl:gap-12">
            {/* DESKTOP LEFT COLUMN (1/3): Monumental Title (+10%), 2x Larger Slogan, Bottom "Увесь каталог" (2x) + Side Nav Arrows & Progress */}
            <div className="hidden lg:col-span-4 lg:flex lg:h-[520px] lg:flex-col lg:justify-between xl:h-[560px]">
              <div>
                <h2 className="-mt-[0.08em] font-display text-[3.85rem] leading-[0.92] font-bold tracking-[-0.015em] uppercase text-pearl xl:text-[4.65rem]">
                  {t("home.bestsellersTitle")}
                </h2>
                <p className="mt-5 max-w-[380px] text-[22px] leading-[1.35] font-normal text-pearl/78 xl:mt-6 xl:text-[25px]">
                  {lang === "uk"
                    ? "Формули, до яких повертаються з першого дотику. Чисті активи для природного сяйва щодня."
                    : "Formulas you return to from the very first touch. Pure actives for natural radiance every day."}
                </p>
              </div>

              {/* Bottom of Left Column: "Увесь каталог" (2x larger) + Carousel Arrows & Progress right underneath */}
              <div className="pt-4">
                <Link
                  href="/catalog"
                  className="group inline-flex items-center gap-3 text-xl font-bold tracking-[0.1em] text-pearl uppercase transition-colors hover:text-accent xl:text-2xl"
                >
                  <span>{lang === "uk" ? "Увесь каталог" : "Full Catalog"}</span>
                  <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5 xl:h-6 xl:w-6" />
                </Link>

                {showDesktopControls && (
                  <div className="mt-4 flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => scrollDesktopByOneCard(-1)}
                      disabled={!canScrollPrev}
                      aria-label={lang === "uk" ? "Попередня картка" : "Previous card"}
                      className="flex h-8 w-8 items-center justify-center text-pearl/75 transition-colors hover:text-accent disabled:cursor-not-allowed disabled:opacity-20 disabled:hover:text-pearl/75"
                    >
                      <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
                    </button>

                    <div
                      className="flex items-center gap-2"
                      aria-label="Carousel progress"
                    >
                      {Array.from({ length: desktopStepsCount }).map((_, idx) => {
                        const isActive = idx === desktopSlideIdx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => scrollDesktopToStep(idx)}
                            aria-label={`Position ${idx + 1} of ${desktopStepsCount}`}
                            aria-current={isActive ? "true" : undefined}
                            className="flex h-6 items-center justify-center px-0.5"
                          >
                            <span
                              className={`block h-[2.5px] rounded-none transition-all duration-300 ${
                                isActive
                                  ? "w-10 bg-accent"
                                  : "w-5 bg-pearl/25 hover:bg-pearl/50"
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => scrollDesktopByOneCard(1)}
                      disabled={!canScrollNext}
                      aria-label={lang === "uk" ? "Наступна картка" : "Next card"}
                      className="flex h-8 w-8 items-center justify-center text-pearl/75 transition-colors hover:text-accent disabled:cursor-not-allowed disabled:opacity-20 disabled:hover:text-pearl/75"
                    >
                      <ArrowRight className="h-5 w-5" strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN (2/3 on desktop, swipe deck on mobile): Constant-height single-row carousel with mouse drag + trackpad scroll */}
            <div className="flex min-h-0 flex-1 flex-col lg:col-span-8 lg:block">
              <AnimatePresence mode="wait" initial={false}>
                {showcaseTab === "sets" ? (
                  <motion.div
                    key="sets"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onAnimationComplete={syncDesktopCarouselControls}
                    className="flex min-h-0 flex-1 flex-col lg:block"
                  >
                    {/* Mobile: Single-card horizontal swipe deck */}
                    <MobileSwipeDeck
                      items={BUNDLES}
                      getKey={(b) => b.id}
                      resetKey={`sets-${lang}`}
                      renderItem={(bundle) => (
                        <article className="group relative flex aspect-[4/4.4] w-full flex-col justify-between overflow-hidden rounded-none border-0 bg-espresso">
                          <Link
                            href="/catalog?category=sets"
                            aria-label={bundle.name[lang]}
                            draggable={false}
                            className="absolute inset-0 z-10"
                          />
                          <img
                            loading="lazy"
                            decoding="async"
                            src={bundle.image}
                            alt={bundle.name[lang]}
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink/50 via-ink/18 to-transparent" />
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[66%] bg-gradient-to-t from-ink/96 via-ink/68 to-transparent" />

                          <div className="pointer-events-none relative z-20 flex items-start justify-between p-4">
                            <span className="rounded-none border border-pearl/15 bg-ink/75 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-accent uppercase backdrop-blur-md">
                              {bundle.badge[lang]}
                            </span>
                          </div>

                          <div className="pointer-events-none relative z-20 mt-auto p-5">
                            <h3 className="font-display text-2xl leading-tight font-bold text-pearl">
                              {bundle.name[lang]}
                            </h3>
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-pearl/80">
                              {bundle.subtitle[lang]}
                            </p>

                            <div className="mt-4 flex items-center justify-between gap-3">
                              <div className="flex items-baseline gap-2">
                                <span className="text-lg font-bold text-pearl">
                                  <Price value={bundle.bundlePrice} lang={lang} />
                                </span>
                                <span className="text-xs text-pearl/50 line-through">
                                  <Price value={bundle.originalPrice} lang={lang} />
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  addBundleToCart(bundle.id);
                                  openOverlay("cart");
                                }}
                                className="btn-tactile pointer-events-auto inline-flex items-center gap-1.5 rounded-none bg-surface px-4 py-2.5 text-[11px] font-bold tracking-[0.12em] text-ink uppercase shadow-md hover:bg-accent"
                              >
                                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                                <span>{t("common.quickAdd")}</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      )}
                    />

                    {/* Desktop: Fixed-height single-row horizontal carousel with mouse drag + trackpad */}
                    <div
                      ref={desktopCarouselRef}
                      onScroll={syncDesktopCarouselControls}
                      onMouseDown={handleDesktopMouseDown}
                      onMouseMove={handleDesktopMouseMove}
                      onMouseUp={endDesktopMouseDrag}
                      onMouseLeave={endDesktopMouseDrag}
                      onClickCapture={handleDesktopClickCapture}
                      className={`no-scrollbar hidden select-none lg:flex lg:h-[520px] lg:flex-nowrap lg:gap-6 lg:overflow-x-auto xl:h-[560px] ${
                        showDesktopControls
                          ? isDesktopDragging
                            ? "cursor-grabbing"
                            : "cursor-grab lg:scroll-smooth lg:snap-x lg:snap-mandatory"
                          : ""
                      }`}
                    >
                      {BUNDLES.map((bundle) => (
                        <div
                          key={bundle.id}
                          className={`h-full shrink-0 snap-start ${
                            BUNDLES.length === 1 ? "w-full" : "w-[calc((100%-1.5rem)/2)]"
                          }`}
                        >
                          <article className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-none border-0 bg-espresso">
                            <Link
                              href="/catalog?category=sets"
                              aria-label={bundle.name[lang]}
                              draggable={false}
                              className="absolute inset-0 z-10"
                            />
                            <img
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                              src={bundle.image}
                              alt={bundle.name[lang]}
                              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                            />
                            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink/45 via-ink/15 to-transparent opacity-0 transition-opacity duration-400 group-hover:opacity-100" />
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-ink/90 via-ink/45 to-transparent" />
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-ink/96 via-ink/72 to-transparent opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100" />

                            {/* Top badge glides down on hover (dark navy high-contrast tag) */}
                            <div className="pointer-events-none relative z-20 flex -translate-y-3 items-center justify-between p-6 opacity-0 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100">
                              <span className="border-l-2 border-accent bg-ink/95 px-3.5 py-1.5 text-[13px] leading-none font-bold tracking-[0.18em] text-accent uppercase">
                                {bundle.badge[lang]}
                              </span>
                            </div>

                            {/* Bottom zone: White Name + Aqua Price (turns white on hover); Description lifts generously on hover */}
                            <div className="pointer-events-none relative z-20 mt-auto p-6">
                              <h3 className="line-clamp-2 font-display text-[32px] leading-[1.08] font-semibold text-pearl">
                                {bundle.name[lang]}
                              </h3>

                              <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-400 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:grid-rows-[1fr] group-hover:opacity-100">
                                <div className="overflow-hidden">
                                  <p className="mt-1.5 mb-7 line-clamp-2 text-[13px] leading-relaxed text-pearl/82">
                                    {bundle.subtitle[lang]}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-1.5 flex items-end justify-between gap-3">
                                <div className="flex items-baseline gap-2 leading-none">
                                  <span className="text-xl leading-none font-semibold text-accent transition-colors duration-300 group-hover:text-pearl">
                                    <Price value={bundle.bundlePrice} lang={lang} />
                                  </span>
                                  <span className="text-xs leading-none text-pearl/50 line-through">
                                    <Price value={bundle.originalPrice} lang={lang} />
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addBundleToCart(bundle.id);
                                    openOverlay("cart");
                                  }}
                                  aria-label={t("common.quickAdd")}
                                  className="btn-tactile pointer-events-auto absolute right-6 bottom-6 flex h-11 w-11 shrink-0 translate-y-3 items-center justify-center text-accent opacity-0 drop-shadow-[0_1px_4px_rgba(14,22,30,0.55)] transition-all duration-400 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-pearl group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
                                >
                                  <ShoppingBag className="h-6 w-6" strokeWidth={1.75} />
                                </button>
                              </div>
                            </div>
                          </article>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={showcaseTab}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onAnimationComplete={syncDesktopCarouselControls}
                    className="flex min-h-0 flex-1 flex-col lg:block"
                  >
                    {/* Mobile: Single-card horizontal swipe deck */}
                    <MobileSwipeDeck
                      items={showcaseProducts}
                      getKey={(p) => p.id}
                      resetKey={`${showcaseTab}-${lang}`}
                      renderItem={(product, idx) => (
                        <ProductCard
                          product={product}
                          variant="dark"
                          layout="editorial"
                          wholeCardLink
                          seamlessDark
                          heightClassName="aspect-[4/4.4]"
                          imageOverride={
                            HOME_SHOWCASE_DARK_IMAGES[product.id]
                              ? assetPath(HOME_SHOWCASE_DARK_IMAGES[product.id])
                              : undefined
                          }
                          index={idx}
                        />
                      )}
                    />

                    {/* Desktop: Fixed-height single-row horizontal carousel with mouse drag + trackpad */}
                    <div
                      ref={desktopCarouselRef}
                      onScroll={syncDesktopCarouselControls}
                      onMouseDown={handleDesktopMouseDown}
                      onMouseMove={handleDesktopMouseMove}
                      onMouseUp={endDesktopMouseDrag}
                      onMouseLeave={endDesktopMouseDrag}
                      onClickCapture={handleDesktopClickCapture}
                      className={`no-scrollbar hidden select-none lg:flex lg:h-[520px] lg:flex-nowrap lg:gap-6 lg:overflow-x-auto xl:h-[560px] ${
                        showDesktopControls
                          ? isDesktopDragging
                            ? "cursor-grabbing"
                            : "cursor-grab lg:scroll-smooth lg:snap-x lg:snap-mandatory"
                          : ""
                      }`}
                    >
                      {showcaseProducts.map((product, idx) => (
                        <div
                          key={product.id}
                          className={`h-full shrink-0 snap-start ${
                            showcaseProducts.length === 1
                              ? "w-full"
                              : "w-[calc((100%-1.5rem)/2)]"
                          }`}
                        >
                          <ProductCard
                            product={product}
                            variant="dark"
                            layout="editorial"
                            wholeCardLink
                            seamlessDark
                            heightClassName="h-full"
                            imageOverride={
                              HOME_SHOWCASE_DARK_IMAGES[product.id]
                                ? assetPath(HOME_SHOWCASE_DARK_IMAGES[product.id])
                                : undefined
                            }
                            index={idx}
                          />
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Mobile-only bottom link */}
          <div className="mt-3 flex shrink-0 justify-center px-4 sm:px-8 lg:hidden">
            <Link
              href="/catalog"
              className="group inline-flex items-center gap-2 text-sm font-bold tracking-[0.14em] text-pearl/90 uppercase hover:text-accent"
            >
              <span>{lang === "uk" ? "Увесь каталог" : "Full Catalog"}</span>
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
        className="bg-[#f4efe8] py-4 lg:py-6"
      >
        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
          {/* Mobile-only clean architectural crosshair (+) with symmetrical top/bottom vertical inset */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-line sm:inset-x-8 lg:hidden"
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
                <p className="text-[10px] font-bold tracking-[0.18em] text-accent uppercase">
                  {item.n}
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-ink sm:text-base">
                  {item.label}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== ACT 2.5: EDITORIAL BENTO — INTEGRATED TEXT TILE + 3 CATEGORY TILES ==================== */}
      <section
        data-header-theme="paper"
        className="relative overflow-hidden bg-[#f4efe8] py-14 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:h-[620px] lg:grid-cols-12 lg:grid-rows-2 lg:gap-4 xl:h-[680px]">
            {/* Integrated Open-Canvas Editorial Text Tile (top on mobile, airy top-right 6-col slot on desktop) */}
            <div className="order-1 col-span-2 flex flex-col justify-center bg-transparent py-2 sm:py-4 lg:order-2 lg:col-span-6 lg:row-span-1 lg:px-6 lg:py-4 xl:px-8">
              <div>
                <p className="eyebrow text-accent">
                  {lang === "uk" ? "Напрямки догляду" : "Shop by Category"}
                </p>
                <h2 className="mt-2 font-display text-3xl leading-[0.98] font-bold uppercase text-ink sm:text-4xl xl:text-5xl">
                  {lang === "uk" ? "Обрати догляд" : "Choose Your Ritual"}
                </h2>
                <p className="mt-3 max-w-md text-xs leading-relaxed text-muted sm:text-sm lg:mt-4 lg:text-[15px]">
                  {lang === "uk"
                    ? "Кожна категорія — продумана система чистих ботанічних формул. Оберіть свій напрямок або відкрийте повну колекцію ательє."
                    : "Each category is a curated system of clean botanical formulas. Pick your focus or explore the complete atelier collection."}
                </p>
              </div>

              <div className="mt-6 lg:mt-8">
                <Link
                  href="/catalog"
                  className="btn-tactile group inline-flex min-h-[46px] items-center gap-2.5 rounded-none bg-ink px-6 py-3 text-xs font-bold tracking-[0.16em] text-surface uppercase transition-colors hover:bg-accent hover:text-ink"
                >
                  <span>{lang === "uk" ? "Увесь каталог" : "Full Catalog"}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {bentoCategories.map((cat) => (
              <Link
                key={cat.key}
                href={cat.href}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-none border-0 bg-espresso ${cat.spanClass}`}
              >
                <img
                  loading="lazy"
                  decoding="async"
                  src={assetPath(cat.image)}
                  alt={cat.title[lang]}
                  className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] ${cat.imgPos}`}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-ink/88 via-ink/35 to-transparent transition-opacity duration-500 group-hover:from-ink/94" />

                {/* Top dark-navy count tag (reveals on desktop hover, always visible on mobile) */}
                <div className="relative z-10 flex items-center justify-between p-4 transition-all duration-400 lg:-translate-y-2 lg:p-5 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
                  <span className="border-l-2 border-accent bg-ink/95 px-3 py-1.5 text-[11px] leading-none font-bold tracking-[0.16em] text-accent uppercase">
                    {cat.count[lang]}
                  </span>
                </div>

                {/* Bottom title + subtle bare aqua arrow (whole tile is the link, no square button box) */}
                <div className="relative z-10 mt-auto flex items-end justify-between gap-3 p-4 sm:p-5 lg:p-6">
                  <div className="min-w-0">
                    <h3
                      className={`font-display leading-[1.06] font-semibold text-pearl ${cat.titleSize}`}
                    >
                      {cat.title[lang]}
                    </h3>
                    <p className="mt-1 hidden line-clamp-1 text-xs text-pearl/78 sm:block">
                      {cat.subtitle[lang]}
                    </p>
                  </div>

                  <ArrowUpRight
                    aria-hidden="true"
                    className="mb-0.5 h-5 w-5 shrink-0 text-[#7CCBE0] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.8}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== ACT 3 (V2): DARK SAPPHIRE CINEMA SPOTLIGHT — ICE-BLOOM.MP4 ==================== */}
      <section
        data-header-theme="sapphire"
        className="relative overflow-hidden border-t border-pearl/10 bg-espresso py-16 text-pearl [contain:layout_paint] lg:py-24"
      >
        <div className="relative mx-auto grid w-full max-w-[1440px] items-center gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
          {/* Left: Portrait Video Canvas (zero borders/shadows, pure 90° cinema frame) */}
          <div className="mx-auto w-full max-w-[440px] lg:col-span-6 lg:max-w-[540px]">
            <ParallaxMedia className="aspect-[4/5] w-full rounded-none bg-ink">
              <LazyLoopVideo
                className="h-full w-full object-cover"
                poster={assetPath("/assets/hero/ice-bloom-poster.jpg")}
                src={assetPath("/assets/hero/ice-bloom.mp4")}
              />
            </ParallaxMedia>
          </div>

          {/* Right: Sensory Editorial Spotlight (distinct from INCI accordion — focuses on texture & ritual feel) */}
          <Reveal className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="border-l-2 border-accent pl-3 text-xs font-bold tracking-[0.18em] text-accent uppercase">
                {lang === "uk" ? "Флагман у русі · Хіт №1" : "Flagship in Motion · No. 1 Hit"}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-pearl/75">
                <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                4.95 · 131 {t("pdp.reviewsLabel")}
              </span>
            </div>

            <h2 className="mt-4 font-display text-3xl leading-[1.0] font-bold uppercase text-pearl sm:text-4xl lg:text-5xl">
              {lang === "uk"
                ? "Гель-сироватка «Дотик шовку»"
                : "Silk Touch Hydrating Gel Serum"}
            </h2>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-pearl/75 lg:text-base">
              {lang === "uk"
                ? "Кришталевий гель, який тане при контакті зі шкірою за 5 секунд, миттєво прибирає стягнутість і залишає оксамитовий фініш без краплі липкості."
                : "A crystal-clear gel that melts on contact in 5 seconds, erases tightness immediately, and leaves a velvety finish with zero tackiness."}
            </p>

            {/* 3 Sensory Ritual Notes (zero duplication with Act 5 INCI accordion) */}
            <div className="mt-7 divide-y divide-pearl/12 border-y border-pearl/12 lg:mt-8">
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
                <div key={row.n} className="flex items-start gap-4 py-3.5 lg:py-4">
                  <span className="mt-0.5 text-xs font-bold tracking-[0.16em] text-accent">
                    {row.n}
                  </span>
                  <div>
                    <p className="font-display text-base font-semibold text-pearl lg:text-lg">
                      {row.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-pearl/65">
                      {row.sub}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Instant Buy + Explore */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6 lg:mt-9">
              <button
                type="button"
                onClick={() => {
                  addProductToCart("serum-gel", 1, 0);
                  openOverlay("cart");
                }}
                className="btn-tactile inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-none bg-surface px-7 py-3.5 text-xs font-bold tracking-[0.16em] text-ink uppercase hover:bg-accent lg:min-h-[54px]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  {lang === "uk"
                    ? `Додати у кошик · ${formatPrice(1200, lang)}`
                    : `Add to Bag · ${formatPrice(1200, lang)}`}
                </span>
              </button>

              <Link
                href="/product/serum-gel"
                className="group inline-flex items-center justify-center gap-2 py-2 text-xs font-bold tracking-[0.16em] text-pearl/85 uppercase transition-colors hover:text-accent"
              >
                <span>{lang === "uk" ? "Детальніше про формулу" : "Explore formula"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ==================== ACT 4: ASYMMETRIC EDITORIAL RITUAL + CURATED SETS BENTO ==================== */}
      <section
        id="ritual-finder"
        data-header-theme="parchment"
        className="relative z-10 border-t border-line bg-parchment shadow-[0_24px_48px_-12px_rgba(14,22,30,0.18)]"
      >
        <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 lg:px-12 lg:py-20">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10 xl:gap-12">
            {/* LEFT EDITORIAL COLUMN (4 cols): Pure copy + CTA, zero inner-page masthead bar */}
            <div className="flex flex-col justify-between lg:col-span-4 lg:py-2">
              <div>
                <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
                  <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
                  <span>
                    {lang === "uk" ? "Персональний догляд" : "Personal Care"}
                  </span>
                </p>

                <h2 className="mt-4 font-display text-3xl leading-[1.02] font-bold tracking-[-0.02em] text-ink uppercase sm:text-4xl lg:text-[2.75rem] xl:text-[3.1rem]">
                  {lang === "uk"
                    ? "Не знаєте, з чого почати?"
                    : "Unsure Where to Begin?"}
                </h2>

                <p className="mt-4 text-sm leading-relaxed text-ink-soft/85 sm:text-base">
                  {lang === "uk"
                    ? "Пройдіть 4-кроковий підбір догляду за 30 секунд — або оберіть готовий збалансований набір зі знижкою −10%."
                    : "Take our 30-second 4-step consultation — or choose a ready-made balanced ritual set with −10% off."}
                </p>
              </div>

              <div className="mt-7 flex flex-col items-start gap-4 lg:mt-10">
                <Link
                  href="/quiz"
                  className="btn-tactile inline-flex min-h-[54px] w-full items-center justify-center gap-3 rounded-none bg-ink px-7 py-3.5 text-xs font-bold tracking-[0.14em] text-pearl uppercase transition-colors hover:bg-[#7CCBE0] hover:text-ink sm:w-auto lg:w-full lg:text-sm"
                >
                  <Sparkles className="h-4 w-4 text-[#7CCBE0]" strokeWidth={1.8} />
                  <span>
                    {lang === "uk"
                      ? "Пройти підбір за 30 с"
                      : "Start 30-Sec Ritual Finder"}
                  </span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>

                <Link
                  href="/catalog?category=sets"
                  className="group inline-flex items-center gap-1.5 py-1 text-xs font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:text-accent"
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
                      alt={bundle.name[lang]}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-ink/50 to-transparent" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-ink/95 via-ink/70 to-transparent" />

                    <div className="pointer-events-none relative z-20 p-4">
                      <span className="border-l-2 border-[#7CCBE0] bg-ink/95 px-2.5 py-1.5 text-[11px] leading-none font-bold tracking-[0.15em] text-[#7CCBE0] uppercase">
                        {bundle.badge[lang]}
                      </span>
                    </div>

                    <div className="pointer-events-none relative z-20 mt-auto p-4">
                      <h3 className="font-display text-xl leading-[1.1] font-bold text-pearl">
                        {bundle.name[lang]}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-pearl/80">
                        {bundle.subtitle[lang]}
                      </p>
                      <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-pearl/15 pt-3">
                        <div className="flex items-baseline gap-2 leading-none">
                          <span className="font-display text-xl font-bold text-pearl tabular-nums">
                            <Price value={bundle.bundlePrice} lang={lang} />
                          </span>
                          <span className="text-xs text-pearl/50 line-through tabular-nums">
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
                          className="btn-tactile pointer-events-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-none bg-[#7CCBE0] px-3.5 text-xs font-bold tracking-[0.12em] text-ink uppercase hover:bg-pearl"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.9} />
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
                      alt={BUNDLES[0].name[lang]}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink/50 via-ink/15 to-transparent" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[54%] bg-gradient-to-t from-ink/95 via-ink/68 to-transparent" />

                    <div className="pointer-events-none relative z-20 p-5 lg:p-6">
                      <span className="border-l-2 border-[#7CCBE0] bg-ink/95 px-3 py-1.5 text-xs leading-none font-bold tracking-[0.16em] text-[#7CCBE0] uppercase">
                        {BUNDLES[0].badge[lang]}
                      </span>
                    </div>

                    <div className="pointer-events-none relative z-20 mt-auto p-5 lg:p-6">
                      <p className="text-xs font-semibold tracking-[0.16em] text-[#7CCBE0] uppercase">
                        {lang === "uk" ? "Готовий набір" : "Curated Set"}
                      </p>
                      <h3 className="mt-1 font-display text-2xl leading-[1.08] font-bold text-pearl lg:text-[1.7rem]">
                        {BUNDLES[0].name[lang]}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-pearl/80">
                        {BUNDLES[0].subtitle[lang]}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-pearl/15 pt-4">
                        <div className="flex items-baseline gap-2.5 leading-none">
                          <span className="font-display text-2xl font-bold text-pearl tabular-nums">
                            <Price value={BUNDLES[0].bundlePrice} lang={lang} />
                          </span>
                          <span className="text-xs text-pearl/50 line-through tabular-nums">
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
                          className="btn-tactile pointer-events-auto inline-flex h-10 items-center justify-center gap-2 rounded-none bg-[#7CCBE0] px-4 text-xs font-bold tracking-[0.12em] text-ink uppercase transition-colors hover:bg-pearl"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.9} />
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
                      alt={bundle.name[lang]}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-ink/50 to-transparent" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-ink/95 via-ink/72 to-transparent" />

                    <div className="pointer-events-none relative z-20 p-4">
                      <span className="border-l-2 border-[#7CCBE0] bg-ink/95 px-2.5 py-1 text-[11px] leading-none font-bold tracking-[0.15em] text-[#7CCBE0] uppercase">
                        {bundle.badge[lang]}
                      </span>
                    </div>

                    <div className="pointer-events-none relative z-20 mt-auto p-4 lg:p-5">
                      <h3 className="font-display text-lg leading-[1.12] font-bold text-pearl xl:text-xl">
                        {bundle.name[lang]}
                      </h3>
                      <p className="mt-1 line-clamp-1 text-xs text-pearl/78">
                        {bundle.subtitle[lang]}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-pearl/15 pt-3">
                        <div className="flex items-baseline gap-2 leading-none">
                          <span className="font-display text-lg font-bold text-pearl tabular-nums">
                            <Price value={bundle.bundlePrice} lang={lang} />
                          </span>
                          <span className="text-[11px] text-pearl/50 line-through tabular-nums">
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
                          className="btn-tactile pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-[#7CCBE0] text-ink transition-colors hover:bg-pearl"
                        >
                          <Plus className="h-4 w-4" strokeWidth={2} />
                        </button>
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

      {/* ==================== ACT 5B + 5C (V2): WHITE CURTAIN GLIDING OVER LOCKED WORKSHOP BACKDROP ==================== */}
      <section
        data-header-theme="surface"
        className="relative z-10 border-t border-line bg-surface py-16 shadow-[0_-24px_48px_-12px_rgba(14,22,30,0.22)] lg:py-24"
      >
        <div className="mx-auto max-w-[1440px] space-y-20 px-4 sm:px-8 lg:space-y-24 lg:px-12">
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
                    <h2 className="mt-3 font-display text-3xl leading-[1.02] font-bold tracking-[-0.02em] text-ink uppercase sm:text-4xl lg:text-[2.75rem]">
                      {lang === "uk"
                        ? "Анатомія формул: прозорий INCI"
                        : "Formula Anatomy: Honest INCI"}
                    </h2>
                  </div>

                  <p className="max-w-md text-sm leading-relaxed text-ink-soft/85 lg:pb-1 lg:text-right">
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
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setOpenActiveKey(item.key)}
                        className={`relative shrink-0 pb-3 text-left transition-colors focus:outline-none focus-visible:text-accent ${
                          isSelected ? "text-ink" : "text-muted hover:text-ink"
                        }`}
                      >
                        <span className="inline-flex items-baseline gap-2">
                          <span
                            className={`text-xs font-bold tracking-[0.14em] tabular-nums transition-colors ${
                              isSelected ? "text-accent" : "text-muted/65"
                            }`}
                          >
                            {item.num}
                          </span>
                          <span className="text-xs font-bold tracking-[0.13em] uppercase sm:text-[13px]">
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
                <div className="mt-6 grid grid-cols-1 items-stretch gap-5 lg:mt-8 lg:grid-cols-12 lg:gap-6">
                  {/* Left: Crossfading Active / Formula Visual */}
                  <div className="relative aspect-[4/3] overflow-hidden rounded-none bg-espresso sm:aspect-[16/10] lg:col-span-5 lg:aspect-auto lg:min-h-[430px]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activeItem.key}
                        src={visualSrc}
                        alt={activeItem.name[lang]}
                        initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.42, ease: LUXURY_EASE }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </AnimatePresence>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent" />
                    <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2.5 border-l-2 border-[#7CCBE0] bg-ink/90 px-3 py-1.5 backdrop-blur-xs">
                      <span className="text-xs font-bold tracking-[0.15em] text-[#7CCBE0] tabular-nums">
                        {activeItem.num}
                      </span>
                      <span className="text-xs font-semibold tracking-[0.12em] text-pearl uppercase">
                        {activeItem.role[lang]}
                      </span>
                    </div>
                  </div>

                  {/* Right: Tactile Parchment Dossier + Photo-First Product Cards */}
                  <div className="flex flex-col justify-between bg-parchment/70 p-6 sm:p-8 lg:col-span-7 lg:p-10 xl:p-12">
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
                            <span className="text-xs font-bold tracking-[0.16em] text-accent uppercase">
                              {activeItem.role[lang]}
                            </span>
                            <span className="font-display text-3xl leading-none font-light text-ink/20 tabular-nums lg:text-4xl">
                              {activeItem.num}
                            </span>
                          </div>

                          <h3 className="mt-3 font-display text-2xl leading-[1.08] font-bold text-ink sm:text-3xl lg:text-[2.1rem]">
                            {activeItem.name[lang]}
                          </h3>

                          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
                            {activeItem.desc[lang]}
                          </p>
                        </div>

                        <div className="mt-8 pt-6 border-t border-line/80">
                          <p className="text-xs font-bold tracking-[0.16em] text-muted uppercase">
                            {lang === "uk" ? "У складі формул" : "Featured in Formulas"}
                          </p>

                          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {linkedProducts.map((p) => (
                              <div
                                key={p.id}
                                className="group flex items-center gap-3.5 rounded-none bg-surface p-2.5 pr-3.5 transition-colors hover:bg-paper"
                              >
                                <Link
                                  href={`/product/${p.id}`}
                                  className="relative h-16 w-16 shrink-0 overflow-hidden bg-espresso"
                                >
                                  <img
                                    loading="lazy"
                                    decoding="async"
                                    src={p.image}
                                    alt={p.name[lang]}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                </Link>

                                <div className="min-w-0 flex-1">
                                  <Link
                                    href={`/product/${p.id}`}
                                    className="block truncate font-display text-sm font-semibold text-ink transition-colors hover:text-accent"
                                  >
                                    {p.line ? p.line[lang] : p.name[lang]}
                                  </Link>
                                  <p className="mt-0.5 text-xs font-medium text-muted tabular-nums">
                                    <Price value={p.price} lang={lang} />
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    addProductToCart(p.id, 1, 0);
                                    openOverlay("cart");
                                  }}
                                  aria-label={`${t("common.addToCart")}: ${p.name[lang]}`}
                                  className="btn-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-none bg-ink text-pearl transition-colors hover:bg-[#7CCBE0] hover:text-ink"
                                >
                                  <Plus className="h-4 w-4" strokeWidth={2} />
                                </button>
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
          <div className="border-t border-line pt-16 lg:pt-20">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end lg:gap-4">
              <div>
                <p className="eyebrow text-accent">{t("home.reviewsEyebrow")}</p>
                <h2 className="mt-1 font-display text-2xl font-bold uppercase text-ink sm:text-4xl">
                  {t("home.reviewsTitle")}
                </h2>
              </div>
              <a
                href="https://www.instagram.com/sb.cosm/"
                target="_blank"
                rel="noreferrer"
                className="btn-tactile inline-flex items-center gap-2 rounded-none border border-ink px-4 py-2.5 text-xs font-bold tracking-[0.14em] text-ink uppercase hover:bg-ink hover:text-surface lg:px-5"
              >
                <Instagram className="h-4 w-4 text-accent" />
                <span>@sb.cosm · 16.5K</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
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
                            alt={rev.productName[lang]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                          <span className="absolute bottom-2 left-2 bg-ink/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-pearl uppercase">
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
                        <p className="mt-3 min-h-[72px] text-sm leading-relaxed text-ink-soft">
                          «{rev.text[lang]}»
                        </p>
                        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs font-semibold text-ink">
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
            <div className="mt-7 hidden lg:grid lg:grid-cols-4 lg:gap-6">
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
                          alt={rev.productName[lang]}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                        <span className="absolute bottom-2 left-2 bg-ink/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-pearl uppercase">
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
                      <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">
                        «{rev.text[lang]}»
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs font-semibold text-ink">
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
