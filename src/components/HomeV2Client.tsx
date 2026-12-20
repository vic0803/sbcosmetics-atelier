"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CurtainReveal,
  LUXURY_EASE,
  MastheadRule,
} from "@/components/MotionPrimitives";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import { Price } from "@/components/Price";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";
import { JOURNAL_ARTICLES } from "@/data/journal";
import { PRODUCTS, type Category, type Product } from "@/data/products";
import { buildRitualRecommendation, type QuizGoal } from "@/data/quiz";
import { CLIENT_REVIEWS } from "@/data/reviews";
import { assetPath } from "@/lib/assets";

const SILK_ROLL_EASE: [number, number, number, number] = [0.62, 0, 0.22, 1];

const SENSORY_TEXTURES = [
  {
    num: "01",
    key: "gel",
    productId: "serum-gel",
    label: { uk: "Гіалуроновий гель", en: "Hyaluronic Gel" },
    feel: {
      uk: "Невагома водяниста прохолода, що вбирається за 5 секунд без липкої плівки.",
      en: "Weightless aqua-gel coolness that absorbs in 5 seconds with zero sticky residue.",
    },
    activeTag: {
      uk: "Гіалуронова кислота + CO₂ алое",
      en: "Hyaluronic Acid + CO₂ Aloe",
    },
  },
  {
    num: "02",
    key: "cream",
    productId: "day-cream",
    label: { uk: "Шовковий бар'єрний крем", en: "Satin Barrier Cream" },
    feel: {
      uk: "Ніжна емульсія з холоднопресованих олій мигдалю й ши — фіксує вологу на весь день.",
      en: "Velvet emulsion of cold-pressed almond & shea oils—seals moisture all day.",
    },
    activeTag: {
      uk: "D-пантенол + Рослинні ліпіди",
      en: "D-Panthenol + Plant Lipids",
    },
  },
  {
    num: "03",
    key: "botanical",
    productId: "toner-aloe",
    label: { uk: "Гідролат алое та ромашки", en: "Aloe & Chamomile Hydrosol" },
    feel: {
      uk: "Делікатна тонізація з 0,2% янтарної кислоти — повертає pH 4.8–5.5 одразу після вмивання.",
      en: "Gentle botanical mist with 0.2% succinic acid—restores pH 4.8–5.5 right after cleansing.",
    },
    activeTag: {
      uk: "Янтарна кислота 0,2% + Алое",
      en: "0.2% Succinic Acid + Aloe",
    },
  },
] as const;

const RITUAL_GOALS: Array<{
  goal: QuizGoal;
  title: { uk: string; en: string };
  hint: { uk: string; en: string };
}> = [
  {
    goal: "hydration",
    title: { uk: "Зволоження і сяйво", en: "Hydration & Glow" },
    hint: { uk: "Стягнутість, тьмяність", en: "Tightness & dullness" },
  },
  {
    goal: "eyes",
    title: { uk: "Свіжий погляд без набряків", en: "Rested Eyes & Depuffing" },
    hint: { uk: "Ранкова втома під очима", en: "Morning under-eye fatigue" },
  },
  {
    goal: "barrier",
    title: { uk: "Чутлива шкіра та бар'єр", en: "Sensitive & Barrier Calm" },
    hint: { uk: "Почервоніння, сухість", en: "Redness & reactivity" },
  },
  {
    goal: "clarity",
    title: { uk: "Чисті пори і баланс", en: "Clear Pores & Balance" },
    hint: { uk: "Блиск у Т-зоні, нерівний тон", en: "T-zone shine & uneven tone" },
  },
];

const ATELIER_CHAPTERS = [
  {
    num: "01",
    src: "/assets/editorial/atelier-compounding.jpg",
    title: { uk: "Ручне дозування активів", en: "Hand-Compounded Actives" },
    caption: {
      uk: "Точні лабораторні концентрації без масового конвеєра",
      en: "Exact laboratory concentrations with zero mass-factory shortcuts",
    },
  },
  {
    num: "02",
    src: "/assets/editorial/home-v2-ritual-vessels.jpg",
    title: { uk: "Свіжі малі партії", en: "Fresh Small Batches" },
    caption: {
      uk: "Готуємо лімітовані партії у Львові кожні кілька тижнів",
      en: "Limited batches compounded in Lviv every few weeks",
    },
  },
  {
    num: "03",
    src: "/assets/editorial/journal-chamomile-apothecary.jpg",
    title: { uk: "Галицька традиція ботаніки", en: "Galician Botanical Heritage" },
    caption: {
      uk: "Холодна CO₂-екстракція ромашки, алое та чистих олій",
      en: "Cold CO₂ extraction of chamomile, aloe, and pure plant oils",
    },
  },
] as const;

type ShowcaseFilter = "all" | Category;

export function HomeV2Client({
  products = PRODUCTS,
}: {
  products?: Product[];
}) {
  const { lang, addProductToCart, addMultipleProductsToCart, openOverlay } =
    useStore();

  // Chapter 1: Hero subtle scroll depth
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImgScale = useTransform(heroScroll, [0, 1], [1.0, 1.07]);
  const heroCopyY = useTransform(heroScroll, [0, 1], [0, -44]);
  const heroCopyOpacity = useTransform(heroScroll, [0, 0.78], [1, 0]);

  // Chapter 2: Interactive Sensory Texture Stage
  const [sensoryIdx, setSensoryIdx] = useState(0);
  const activeSensory = SENSORY_TEXTURES[sensoryIdx];
  const activeSensoryProduct = useMemo(
    () =>
      products.find((p) => p.id === activeSensory.productId) ?? products[0],
    [products, activeSensory.productId]
  );

  // Chapter 3: Signature Formulas Carousel
  const [activeCategory, setActiveCategory] = useState<ShowcaseFilter>("all");
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const filteredProducts = useMemo(() => {
    if (activeCategory === "all") return products;
    return products.filter((p) => p.category === activeCategory);
  }, [products, activeCategory]);

  const syncCarousel = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(el.scrollLeft < maxScroll - 4);
  }, []);

  useEffect(() => {
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
    const id = window.setTimeout(syncCarousel, 80);
    window.addEventListener("resize", syncCarousel, { passive: true });
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("resize", syncCarousel);
    };
  }, [activeCategory, syncCarousel]);

  const scrollByOne = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    const first = slideRefs.current[0];
    const step = first ? first.offsetWidth + 20 : 340;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = carouselRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      startX: e.pageX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || !carouselRef.current) return;
    const dx = e.pageX - d.startX;
    if (Math.abs(dx) > 6) d.moved = true;
    if (d.moved) {
      e.preventDefault();
      carouselRef.current.scrollLeft = d.startScrollLeft - dx * 1.15;
    }
  };

  const endMouseDrag = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    syncCarousel();
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 60);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // Chapter 4: Personal Skin Ritual Split
  const [selectedGoal, setSelectedGoal] = useState<QuizGoal>("hydration");
  const ritualProtocol = useMemo(() => {
    const base = buildRitualRecommendation({
      skinType:
        selectedGoal === "clarity"
          ? "oily"
          : selectedGoal === "barrier"
            ? "sensitive"
            : "dry",
      goal: selectedGoal,
      intensity: "minimal",
      extra: "none",
    });
    const liveSteps = base.steps.slice(0, 3).map((s) => ({
      ...s,
      product: products.find((p) => p.id === s.product.id) ?? s.product,
    }));
    const totalPrice = liveSteps.reduce((sum, s) => sum + s.product.price, 0);
    const bundlePrice = Math.round(totalPrice * 0.9);
    return { ...base, steps: liveSteps, totalPrice, bundlePrice };
  }, [selectedGoal, products]);

  // Chapter 5: Lviv Atelier Switcher + Scroll Clip-Path Reveal
  const [atelierIdx, setAtelierIdx] = useState(0);
  const activeAtelier = ATELIER_CHAPTERS[atelierIdx];
  const atelierMediaRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: atelierScroll } = useScroll({
    target: atelierMediaRef,
    offset: ["start end", "center center"],
  });
  const atelierClip = useTransform(
    atelierScroll,
    [0, 1],
    ["inset(5% 7% 5% 7%)", "inset(0% 0% 0% 0%)"]
  );

  // Chapter 6: Journal + Community Quote
  const [reviewIdx, setReviewIdx] = useState(0);
  const reviews = useMemo(() => CLIENT_REVIEWS.slice(0, 4), []);
  const activeReview = reviews[reviewIdx] ?? reviews[0];
  const latestJournal = JOURNAL_ARTICLES.slice(0, 3);

  const filterTabs: Array<{ key: ShowcaseFilter; uk: string; en: string }> = [
    { key: "all", uk: "Усі формули", en: "All Formulas" },
    { key: "face", uk: "Обличчя", en: "Face" },
    { key: "body", uk: "Тіло", en: "Body" },
    { key: "hair", uk: "Волосся", en: "Hair" },
  ];

  return (
    <div className="overflow-x-clip bg-parchment text-ink">
      {/* ================================================================
          CHAPTER 1: SUNLIT TRAVERTINE EDITORIAL HERO (NEW BESPOKE PHOTO)
         ================================================================ */}
      <section
        ref={heroRef}
        data-header-theme="hero"
        className="relative flex min-h-[96dvh] w-full items-end overflow-hidden bg-paper text-ink lg:min-h-[100svh] lg:items-center"
      >
        <motion.div
          style={{ scale: heroImgScale }}
          className="absolute inset-0 h-full w-full will-change-transform"
        >
          <img
            src={assetPath("/assets/editorial/home-v2-hero.jpg")}
            alt={
              lang === "uk"
                ? "Жива тиша та природне сяйво шкіри Sophie Bilynska Cosmetics"
                : "Living calm and natural glow by Sophie Bilynska Cosmetics"
            }
            className="h-full w-full object-cover object-[72%_28%] lg:object-right"
          />
        </motion.div>

        {/* Subtle warm-parchment legibility veil ONLY on mobile where portrait sits behind copy */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-parchment/95 via-parchment/55 to-transparent lg:bg-gradient-to-r lg:from-parchment/70 lg:via-parchment/15 lg:to-transparent" />

        <motion.div
          style={{ y: heroCopyY, opacity: heroCopyOpacity }}
          className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pt-32 pb-14 sm:px-8 lg:px-12 lg:pt-28 lg:pb-12"
        >
          <div className="max-w-[560px]">
            <motion.p
              initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
              animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
              transition={{ duration: 0.85, ease: LUXURY_EASE }}
              className="eyebrow inline-flex items-center gap-2.5 text-ink/80"
            >
              <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
              <span>
                {lang === "uk"
                  ? "Ательє ботанічної космецевтики · Львів"
                  : "Botanical Skincare Atelier · Lviv"}
              </span>
            </motion.p>

            <h1 className="mt-4 font-display text-4xl leading-[1.01] font-bold tracking-[-0.025em] text-ink uppercase sm:text-5xl lg:text-[4.35rem] xl:text-[5rem]">
              {lang === "uk" ? (
                <>
                  <CurtainReveal delay={0.08}>Жива тиша</CurtainReveal>
                  <CurtainReveal delay={0.16}>та сяйво</CurtainReveal>
                  <CurtainReveal
                    delay={0.24}
                    className="text-outline-ink mt-1 tracking-[0.02em]"
                  >
                    вашої шкіри
                  </CurtainReveal>
                </>
              ) : (
                <>
                  <CurtainReveal delay={0.08}>Living calm</CurtainReveal>
                  <CurtainReveal delay={0.16}>and natural</CurtainReveal>
                  <CurtainReveal
                    delay={0.24}
                    className="text-outline-ink mt-1 tracking-[0.02em]"
                  >
                    skin glow
                  </CurtainReveal>
                </>
              )}
            </h1>

            <motion.p
              initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
              animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
              transition={{ duration: 0.9, delay: 0.26, ease: LUXURY_EASE }}
              className="mt-5 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base lg:text-[17px]"
            >
              {lang === "uk"
                ? "Малі партії фізіологічного догляду з надкритичними CO₂-екстрактами, гіалуроновою кислотою та чистими оліями — створено технологом у Львові."
                : "Small-batch physiological skincare with supercritical CO₂ extracts, bio-fermented hyaluronic acid, and cold-pressed oils—compounded in Lviv."}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.34, ease: LUXURY_EASE }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <Link
                href="/catalog"
                className="btn-tactile inline-flex min-h-[54px] items-center justify-center gap-3 rounded-none bg-ink px-8 py-4 text-xs font-bold tracking-[0.16em] text-pearl uppercase transition-colors hover:bg-[#7CCBE0] hover:text-ink"
              >
                <span>{lang === "uk" ? "Обрати догляд" : "Explore Catalog"}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
              </Link>

              <Link
                href="/quiz"
                className="group inline-flex min-h-[54px] items-center gap-2 px-2 text-xs font-bold tracking-[0.15em] text-ink uppercase transition-colors hover:text-accent"
              >
                <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.8} />
                <span className="border-b border-ink/45 pb-0.5 group-hover:border-accent">
                  {lang === "uk" ? "Пройти Skin Ritual" : "Build Skin Ritual"}
                </span>
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </motion.div>

            <div className="mt-10 hidden items-center gap-5 border-t border-ink/15 pt-4 text-[11px] font-semibold tracking-[0.14em] text-ink-soft/80 uppercase lg:inline-flex">
              <span>pH 4.8–5.5</span>
              <span className="text-accent">·</span>
              <span>
                {lang === "uk" ? "Малі партії · Львів" : "Small Batches · Lviv"}
              </span>
              <span className="text-accent">·</span>
              <span>100% INCI</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ================================================================
          CHAPTER 2: 01 · INTERACTIVE SENSORY TEXTURES STAGE (NEW MACRO PHOTO)
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="border-t border-line bg-parchment py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between gap-4 pb-4">
            <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
              <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
              <span>
                {lang === "uk"
                  ? "01 · Сенсорика формул"
                  : "01 · Formula Sensorics"}
              </span>
            </p>
            <span className="hidden text-[11px] font-medium tracking-[0.18em] text-muted uppercase tabular-nums sm:inline">
              {lang === "uk"
                ? "ТЕКСТУРИ БЕЗ СИЛІКОНІВ"
                : "SILICONE-FREE TEXTURES"}
            </span>
          </div>
          <MastheadRule delay={0.04} />

          <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-10 lg:grid-cols-12 lg:items-stretch lg:gap-10">
            {/* Left 7 Cols: Newly Generated Tactile Macro Travertine Photograph */}
            <div className="relative overflow-hidden border border-line bg-espresso lg:col-span-7">
              <img
                loading="lazy"
                decoding="async"
                src={assetPath("/assets/editorial/home-v2-texture-macro.jpg")}
                alt={
                  lang === "uk"
                    ? "Макро-текстури крему, гіалуронового гелю та ботанічної олії на травертині"
                    : "Macro botanical cream, hyaluronic gel, and cold-pressed oil on travertine"
                }
                className="aspect-[16/10] h-full w-full object-cover lg:aspect-auto"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 p-5 text-pearl">
                <span className="text-[10px] font-bold tracking-[0.18em] text-[#7CCBE0] uppercase">
                  {activeSensory.activeTag[lang]}
                </span>
                <span className="font-display text-xs font-semibold tracking-[0.16em] text-pearl/75 tabular-nums">
                  {activeSensory.num} / 03
                </span>
              </div>
            </div>

            {/* Right 5 Cols: 3 Sensory Selectors + Live Obsidian Product Card */}
            <div className="flex flex-col justify-between gap-6 lg:col-span-5">
              <div>
                <h2 className="font-display text-2xl leading-[1.06] font-bold tracking-[-0.02em] text-ink uppercase sm:text-3xl lg:text-4xl">
                  {lang === "uk"
                    ? "Відчуття, які шкіра впізнає з першого дотику"
                    : "Textures Your Skin Recognizes Instantly"}
                </h2>

                <div className="mt-5 divide-y divide-line border-t border-b border-line">
                  {SENSORY_TEXTURES.map((tex, idx) => {
                    const active = idx === sensoryIdx;
                    return (
                      <button
                        key={tex.key}
                        type="button"
                        onClick={() => setSensoryIdx(idx)}
                        className={`group flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors ${
                          active
                            ? "bg-ink px-4 text-pearl"
                            : "px-1 text-ink hover:bg-[#7CCBE0] hover:px-4 hover:text-ink"
                        }`}
                      >
                        <div className="flex items-baseline gap-3.5">
                          <span
                            className={`font-display text-xs font-bold tracking-[0.16em] tabular-nums ${
                              active
                                ? "text-[#7CCBE0]"
                                : "text-accent group-hover:text-ink"
                            }`}
                          >
                            {tex.num}
                          </span>
                          <span className="font-display text-sm font-bold sm:text-base">
                            {tex.label[lang]}
                          </span>
                        </div>
                        <ArrowRight
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? "text-[#7CCBE0]"
                              : "text-muted/50 group-hover:text-ink"
                          }`}
                          strokeWidth={1.75}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Rolling Formula Spotlight Card */}
              {activeSensoryProduct && (
                <div className="relative overflow-hidden border border-ink bg-ink p-5 text-pearl">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSensory.key}
                      initial={{ y: 14, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -12, opacity: 0 }}
                      transition={{ duration: 0.36, ease: SILK_ROLL_EASE }}
                    >
                      <p className="text-xs leading-relaxed text-pearl/78">
                        {activeSensory.feel[lang]}
                      </p>

                      <div className="mt-4 flex items-center gap-3.5 border-t border-pearl/15 pt-4">
                        <Link
                          href={`/product/${activeSensoryProduct.id}`}
                          className="h-16 w-14 shrink-0 overflow-hidden bg-espresso"
                        >
                          <img
                            src={activeSensoryProduct.image}
                            alt={activeSensoryProduct.name[lang]}
                            className="h-full w-full object-cover"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/product/${activeSensoryProduct.id}`}
                            className="block truncate font-display text-base font-bold text-pearl transition-colors hover:text-[#7CCBE0]"
                          >
                            {activeSensoryProduct.line
                              ? activeSensoryProduct.line[lang]
                              : activeSensoryProduct.name[lang]}
                          </Link>
                          <p className="mt-0.5 truncate text-xs text-pearl/65">
                            {activeSensoryProduct.productType[lang]}
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#7CCBE0] tabular-nums">
                            <Price
                              value={activeSensoryProduct.price}
                              lang={lang}
                            />
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            addProductToCart(activeSensoryProduct.id, 1, 0);
                            openOverlay("cart");
                          }}
                          aria-label={
                            lang === "uk" ? "Додати в кошик" : "Add to bag"
                          }
                          className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-[#7CCBE0] text-ink transition-colors hover:bg-pearl"
                        >
                          <Plus className="h-4 w-4" strokeWidth={2} />
                        </button>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 3: 02 · SIGNATURE FORMULAS CAROUSEL
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="border-t border-line bg-parchment py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between gap-4 pb-4">
            <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
              <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
              <span>
                {lang === "uk"
                  ? "02 · Колекція формул"
                  : "02 · Formula Collection"}
              </span>
            </p>
            <Link
              href="/catalog"
              className="group inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-ink uppercase transition-colors hover:text-accent"
            >
              <span>{lang === "uk" ? "Весь каталог" : "View All"}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
          <MastheadRule delay={0.04} />

          <div className="mt-7 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h2 className="font-display text-3xl leading-[1.04] font-bold tracking-[-0.025em] text-ink uppercase sm:text-5xl">
                {lang === "uk"
                  ? "Формули щоденного ритуалу"
                  : "Daily Ritual Formulas"}
              </h2>

              <div className="no-scrollbar mt-5 flex items-center gap-6 overflow-x-auto border-b border-line">
                {filterTabs.map((tab) => {
                  const active = activeCategory === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveCategory(tab.key)}
                      className={`relative shrink-0 pb-3 text-xs font-bold tracking-[0.15em] uppercase transition-colors ${
                        active ? "text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      {tab[lang]}
                      {active && (
                        <span className="absolute inset-x-0 bottom-0 h-[2px] bg-accent" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={() => scrollByOne(-1)}
                disabled={!canScrollPrev}
                aria-label="Previous"
                className="flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink disabled:opacity-25"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => scrollByOne(1)}
                disabled={!canScrollNext}
                aria-label="Next"
                className="flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink disabled:opacity-25"
              >
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            onScroll={syncCarousel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={endMouseDrag}
            onMouseLeave={endMouseDrag}
            onClickCapture={handleClickCapture}
            className={`no-scrollbar mt-8 flex gap-4 overflow-x-auto sm:gap-5 ${
              isDragging
                ? "cursor-grabbing select-none"
                : "cursor-grab snap-x snap-mandatory scroll-smooth"
            }`}
          >
            {filteredProducts.map((prod, idx) => (
              <div
                key={prod.id}
                ref={(node) => {
                  slideRefs.current[idx] = node;
                }}
                className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[calc(25%-15px)]"
              >
                <ProductCard
                  product={prod}
                  layout="editorial"
                  density="compact"
                  showTypeAtRest
                  heightClassName="aspect-[10/12] lg:aspect-[4/5]"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 4: 03 · PERSONAL SKIN RITUAL SPLIT (100% UNIFIED WITH /QUIZ)
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="border-t border-line bg-parchment py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
            <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
              <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
              <span>
                {lang === "uk"
                  ? "03 · Персональний Skin Ritual"
                  : "03 · Personal Skin Ritual"}
              </span>
            </p>
            <Link
              href="/quiz"
              className="group inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-ink uppercase transition-colors hover:text-accent"
            >
              <span>
                {lang === "uk"
                  ? "Повний 4-кроковий тест"
                  : "Full 4-Step Consultation"}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
          <MastheadRule delay={0.04} />

          <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-10 lg:grid-cols-12 lg:items-start lg:gap-10">
            <div className="lg:col-span-4">
              <h2 className="font-display text-2xl leading-[1.05] font-bold tracking-[-0.02em] text-ink uppercase sm:text-4xl">
                {lang === "uk"
                  ? "Яка ваша головна задача зараз?"
                  : "What Is Your Main Skin Goal?"}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {lang === "uk"
                  ? "Оберіть пріоритет — протокол праворуч оновиться миттєво."
                  : "Select your priority to preview your matched protocol live."}
              </p>

              <div className="mt-6 divide-y divide-line border-t border-b border-line">
                {RITUAL_GOALS.map((item, idx) => {
                  const active = selectedGoal === item.goal;
                  return (
                    <button
                      key={item.goal}
                      type="button"
                      onClick={() => setSelectedGoal(item.goal)}
                      className={`group flex w-full items-center justify-between gap-4 py-4 text-left transition-colors ${
                        active
                          ? "bg-ink px-4 text-pearl"
                          : "px-1 text-ink hover:bg-[#7CCBE0] hover:px-4 hover:text-ink"
                      }`}
                    >
                      <div className="flex items-baseline gap-3.5">
                        <span
                          className={`font-display text-xs font-bold tracking-[0.16em] tabular-nums ${
                            active
                              ? "text-[#7CCBE0]"
                              : "text-accent group-hover:text-ink"
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <div>
                          <p className="font-display text-base font-bold leading-snug">
                            {item.title[lang]}
                          </p>
                          <p
                            className={`mt-0.5 text-xs ${
                              active
                                ? "text-pearl/70"
                                : "text-muted group-hover:text-ink/80"
                            }`}
                          >
                            {item.hint[lang]}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 ${
                          active
                            ? "text-[#7CCBE0]"
                            : "text-muted/50 group-hover:text-ink"
                        }`}
                        strokeWidth={1.75}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="border border-ink bg-ink p-5 text-pearl sm:p-6">
                <span className="inline-flex items-center gap-2 bg-[#7CCBE0] px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] text-ink uppercase">
                  <Sparkles className="h-3 w-3" strokeWidth={1.8} />
                  {lang === "uk"
                    ? "Рекомендація технолога · −10% SOPHIE10"
                    : "Technologist Match · −10% SOPHIE10"}
                </span>
                <div className="relative mt-3 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedGoal}
                      initial={{ y: "55%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "-55%", opacity: 0 }}
                      transition={{ duration: 0.42, ease: SILK_ROLL_EASE }}
                    >
                      <h3 className="font-display text-xl font-bold uppercase sm:text-2xl">
                        {ritualProtocol.title[lang]}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-pearl/75 sm:text-sm">
                        {ritualProtocol.summary[lang]}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 py-4 sm:grid-cols-3">
                {ritualProtocol.steps.map((step, idx) => (
                  <div key={`v2-step-${idx}`}>
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-[0.16em] uppercase">
                      <span className="text-accent">
                        {lang === "uk" ? `Крок 0${idx + 1}` : `Step 0${idx + 1}`}
                      </span>
                      <span className="truncate font-medium text-muted">
                        {step.slot[lang].split("·")[1]?.trim()}
                      </span>
                    </div>
                    <div className="relative overflow-hidden">
                      <AnimatePresence initial={false}>
                        <motion.div
                          key={step.product.id}
                          initial={{ y: "calc(100% + 16px)", opacity: 0.35 }}
                          animate={{ y: "0%", opacity: 1 }}
                          exit={{
                            y: "calc(-100% - 16px)",
                            opacity: 0.35,
                            position: "absolute",
                            top: 0,
                            left: 0,
                            right: 0,
                          }}
                          transition={{
                            duration: 0.65,
                            ease: SILK_ROLL_EASE,
                          }}
                        >
                          <ProductCard
                            product={step.product}
                            layout="editorial"
                            density="compact"
                            showTypeAtRest
                            heightClassName="aspect-[10/11]"
                          />
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-start justify-between gap-4 border border-ink bg-ink p-5 text-pearl sm:flex-row sm:items-center sm:p-6">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-[#7CCBE0] uppercase">
                    {ritualProtocol.steps.length}{" "}
                    {lang === "uk"
                      ? "засоби · −10% за промо SOPHIE10"
                      : "formulas · −10% with SOPHIE10"}
                  </p>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="font-display text-2xl font-bold text-pearl tabular-nums sm:text-3xl">
                      <Price value={ritualProtocol.bundlePrice} lang={lang} />
                    </span>
                    <span className="text-sm text-pearl/45 line-through tabular-nums">
                      <Price value={ritualProtocol.totalPrice} lang={lang} />
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addMultipleProductsToCart(
                      ritualProtocol.steps.map((s) => s.product.id),
                      lang === "uk"
                        ? "Ваш підібраний ритуал додано в кошик!"
                        : "Your matched ritual has been added to bag!"
                    );
                    openOverlay("cart");
                  }}
                  className="btn-tactile inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-none bg-[#7CCBE0] px-7 py-3.5 text-xs font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:bg-pearl sm:w-auto"
                >
                  <BoutiqueBagIcon className="h-4 w-4" strokeWidth={1.8} />
                  <span>
                    {lang === "uk" ? "Додати весь ритуал" : "Add Full Ritual"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 5: 04 · LVIV ATELIER INTERACTIVE OBSIDIAN MONOLITH
         ================================================================ */}
      <section data-header-theme="navy" className="bg-ink text-pearl">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:min-h-[660px] lg:grid-cols-2">
          <div className="flex flex-col justify-between px-5 py-16 sm:px-8 lg:px-12 lg:py-20 lg:pr-16">
            <div>
              <p className="eyebrow inline-flex items-center gap-2.5 text-[#7CCBE0]">
                <span className="h-[1.5px] w-5 bg-[#7CCBE0]" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "04 · Львівське ательє"
                    : "04 · The Lviv Atelier"}
                </span>
              </p>

              <blockquote className="mt-5 font-display text-2xl leading-[1.08] font-bold tracking-[-0.02em] text-pearl sm:text-4xl">
                {lang === "uk"
                  ? "«Справжній догляд не маскує шкіру — він повертає їй спокій, природний бар'єр і власне сяйво.»"
                  : "“True skincare never masks skin — it restores calm, strengthens the barrier, and reveals your own glow.”"}
              </blockquote>
            </div>

            <div className="mt-8">
              <div className="divide-y divide-pearl/15 border-t border-b border-pearl/15">
                {ATELIER_CHAPTERS.map((ch, idx) => {
                  const active = idx === atelierIdx;
                  return (
                    <button
                      key={ch.num}
                      type="button"
                      onClick={() => setAtelierIdx(idx)}
                      className={`group flex w-full items-center justify-between gap-4 py-4 text-left transition-colors ${
                        active
                          ? "bg-pearl/10 px-4 text-pearl"
                          : "px-1 text-pearl/70 hover:bg-pearl/5 hover:px-4 hover:text-pearl"
                      }`}
                    >
                      <div className="flex items-baseline gap-3.5">
                        <span className="font-display text-xs font-bold tracking-[0.16em] text-[#7CCBE0] tabular-nums">
                          {ch.num}
                        </span>
                        <div>
                          <p className="font-display text-base font-bold">
                            {ch.title[lang]}
                          </p>
                          <p className="mt-0.5 text-xs text-pearl/60">
                            {ch.caption[lang]}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-[#7CCBE0]" : "text-pearl/35"
                        }`}
                        strokeWidth={1.75}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-7">
                <Link
                  href="/atelier"
                  className="btn-tactile inline-flex min-h-[50px] items-center gap-3 rounded-none bg-[#7CCBE0] px-8 py-3.5 text-xs font-bold tracking-[0.16em] text-ink uppercase transition-colors hover:bg-pearl"
                >
                  <span>
                    {lang === "uk"
                      ? "Історія бренду та сертифікати"
                      : "Brand Story & Certificates"}
                  </span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                </Link>
              </div>
            </div>
          </div>

          <div
            ref={atelierMediaRef}
            className="relative min-h-[380px] overflow-hidden bg-espresso lg:min-h-full"
          >
            <motion.div
              style={{ clipPath: atelierClip }}
              className="h-full w-full overflow-hidden will-change-[clip-path]"
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeAtelier.src}
                  src={assetPath(activeAtelier.src)}
                  alt={activeAtelier.title[lang]}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, ease: LUXURY_EASE }}
                  className="h-full w-full object-cover"
                />
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 6: 05 · JOURNAL + COMMUNITY NOTES
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="border-t border-line bg-parchment py-16 pb-28 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between gap-4 pb-4">
            <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
              <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
              <span>
                {lang === "uk"
                  ? "05 · Журнал технолога"
                  : "05 · Technologist Journal"}
              </span>
            </p>
            <Link
              href="/journal"
              className="group inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-ink uppercase transition-colors hover:text-accent"
            >
              <span>{lang === "uk" ? "Усі статті" : "All Essays"}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
          <MastheadRule delay={0.04} />

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 lg:mt-10 lg:gap-8">
            {latestJournal.map((article) => (
              <Link
                key={article.slug}
                href={`/journal/${article.slug}`}
                className="group block"
              >
                <div className="overflow-hidden border border-line bg-espresso">
                  <img
                    loading="lazy"
                    decoding="async"
                    src={article.cover}
                    alt={article.title[lang]}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                </div>
                <p className="mt-4 text-[10px] font-bold tracking-[0.16em] text-accent uppercase">
                  {article.category[lang]} · {article.readTime[lang]}
                </p>
                <h3 className="mt-1.5 font-display text-lg leading-snug font-bold text-ink transition-colors group-hover:text-accent sm:text-xl">
                  {article.title[lang]}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                  {article.excerpt[lang]}
                </p>
              </Link>
            ))}
          </div>

          <div className="mt-16 border-t border-line pt-14 text-center lg:mt-20 lg:pt-16">
            <p className="eyebrow text-accent">
              {lang === "uk"
                ? "Відгуки спільноти · 16.5K @sb.cosm"
                : "Community Notes · 16.5K @sb.cosm"}
            </p>
            <div className="mx-auto mt-5 min-h-[110px] max-w-3xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeReview.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.36, ease: LUXURY_EASE }}
                >
                  <blockquote className="font-display text-xl leading-[1.32] font-semibold text-ink sm:text-2xl">
                    «{activeReview.text[lang]}»
                  </blockquote>
                  <p className="mt-4 text-xs font-bold tracking-[0.16em] text-muted uppercase">
                    {activeReview.author[lang]} · {activeReview.city[lang]}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-6 flex items-center justify-center gap-2">
              {reviews.map((rev, idx) => (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => setReviewIdx(idx)}
                  aria-label={`Review ${idx + 1}`}
                  className="flex h-6 items-center px-1"
                >
                  <span
                    className={`block h-[2.5px] transition-all duration-300 ${
                      idx === reviewIdx
                        ? "w-10 bg-accent"
                        : "w-4 bg-ink/20 hover:bg-ink/45"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
