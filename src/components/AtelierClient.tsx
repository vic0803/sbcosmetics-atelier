"use client";

import {
  Archive,
  ArrowRight,
  Award,
  ChevronDown,
  FlaskConical,
  Leaf,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CurtainReveal, LUXURY_EASE } from "@/components/MotionPrimitives";
import { useStore } from "@/context/StoreContext";
import { assetPath } from "@/lib/assets";
import { imageSrcSet } from "@/lib/responsive-image";

const SLIDE_DURATION_MS = 5500;
const ORIGIN_DURATION_MS = 6000;

const ATELIER_SLIDES = [
  {
    src: "/assets/editorial/campaign-atelier.jpg",
    num: "01",
    caption: { uk: "Лабораторія у Львові", en: "The Lviv Atelier" },
    alt: { uk: "Ательє Sophie Bilynska у Львові", en: "Sophie Bilynska Lviv atelier" },
  },
  {
    src: "/assets/editorial/atelier-compounding.jpg",
    num: "02",
    caption: { uk: "Ручне дозування активів", en: "Hand-Compounded Actives" },
    alt: {
      uk: "Точне дозування ботанічних олій піпеткою у лабораторії",
      en: "Precise compounding of botanical oils with a glass pipette",
    },
  },
  {
    src: "/assets/editorial/journal-actives.jpg",
    num: "03",
    caption: { uk: "CO₂-екстракти та чисті формули", en: "CO₂ Extracts & Pure Actives" },
    alt: {
      uk: "Гіалуроновий гель, ботанічна олія та свіже алое на травертині",
      en: "Hyaluronic gel, botanical oil, and fresh aloe on travertine stone",
    },
  },
  {
    src: "/assets/editorial/atelier-vessels.jpg",
    num: "04",
    caption: { uk: "Малі партії та сенсорика текстур", en: "Small Batches & Textures" },
    alt: {
      uk: "Малі партії кремів і сироваток Sophie Bilynska на кам'яному столі",
      en: "Small-batch creams and serums arranged on a sunlit travertine table",
    },
  },
] as const;

export function AtelierClient() {
  const { lang, t } = useStore();
  const prefersReducedMotion = useSafeReducedMotion();

  const [activeSlide, setActiveSlide] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);

  // Chapter 2: Interactive + Auto-Cycling Brand Origin (01..04)
  const [activeOriginIdx, setActiveOriginIdx] = useState<number>(0);
  const [isOriginPaused, setIsOriginPaused] = useState(false);

  // Chapter 4: Sticky Editorial Split (desktop) + Accordion (mobile)
  const [activePillarIdx, setActivePillarIdx] = useState<number>(0);
  const [activeMobileIdx, setActiveMobileIdx] = useState<number | null>(0);

  useEffect(() => {
    if (prefersReducedMotion || isCarouselPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % ATELIER_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isCarouselPaused, activeSlide]);

  useEffect(() => {
    if (prefersReducedMotion || isOriginPaused) return;
    const timer = window.setInterval(() => {
      setActiveOriginIdx((prev) => (prev + 1) % 4);
    }, ORIGIN_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isOriginPaused, activeOriginIdx]);

  const heroFacts = [
    {
      value: "100%",
      label: { uk: "Еко-складники & CO₂", en: "Eco & CO₂ Actives" },
    },
    {
      value: "INCI",
      label: { uk: "Повний прозорий склад", en: "Full Open Disclosure" },
    },
    {
      value: "LVIV",
      label: { uk: "Малі свіжі партії", en: "Small-Batch Lab" },
    },
  ];

  const originChapters = [
    {
      num: "01",
      title: { uk: "Особистий імпульс", en: "The Personal Spark" },
      shortNote: {
        uk: "Алергічні реакції та пошук справді чистого складу.",
        en: "Allergic reactions and the search for truly clean formulas.",
      },
      lead: {
        uk: "Історія Sophie Bilynska Cosmetics почалася не з бізнес-плану, а з дуже особистого досвіду — чутливої шкіри та алергічних реакцій на звичну косметику з полиць магазинів.",
        en: "Sophie Bilynska Cosmetics did not begin as a business plan—it started from a deeply personal struggle with reactive skin and allergic responses to store-bought cosmetics.",
      },
      body: {
        uk: "За гучними обіцянками на етикетках щоразу ховалися агресивні віддушки, дешеві наповнювачі й мізерні концентрації активів, які лише виснажували захисний бар'єр. Стало очевидно: красивий флакон майже ніколи не гарантує чесного й безпечного складу всередині.",
        en: "Behind polished packaging sat harsh fragrances, filler bases, and trace amounts of actives that only weakened the skin barrier. It became clear that an expensive bottle rarely guarantees an honest, calm formulation inside.",
      },
      takeaway: {
        label: { uk: "Точка відліку", en: "Starting Point" },
        value: { uk: "Нуль прихованих подразників", en: "Zero Hidden Irritants" },
      },
    },
    {
      num: "02",
      title: { uk: "Шлях технолога", en: "Becoming a Technologist" },
      shortNote: {
        uk: "Освіта, біохімія шкіри, pH-баланс та синергія активів.",
        en: "Certification in cosmetic chemistry, pH, and active synergy.",
      },
      lead: {
        uk: "Замість нескінченного перебору чужих баночок з'явилося рішення розібратися у всьому на рівні науки та косметичної хімії.",
        en: "Instead of endlessly cycling through someone else's jars, Sophie decided to understand skincare from first principles.",
      },
      body: {
        uk: "Софія пройшла професійне навчання й стала сертифікованим косметичним технологом — вивчаючи фізіологію рогового шару, поведінку холоднопресованих олій, надкритичних CO₂-екстрактів і делікатних рослинних емульгаторів. Кожен інгредієнт почав оцінюватися не за трендом, а за його реальною користю для бар'єру.",
        en: "She earned her certification as a cosmetic technologist—studying stratum corneum physiology, cold-pressed plant lipids, supercritical CO₂ botanical extracts, and gentle emulsifiers. Every ingredient was judged not by marketing hype, but by real barrier efficacy.",
      },
      takeaway: {
        label: { uk: "Фундамент", en: "Foundation" },
        value: { uk: "Сертифікована експертиза", en: "Certified Formulation Science" },
      },
    },
    {
      num: "03",
      title: { uk: "Перші формули", en: "First Small Batches" },
      shortNote: {
        uk: "Рецептури для себе й близьких, десятки тестів текстури.",
        en: "Recipes for herself and close friends, refined over dozens of trials.",
      },
      lead: {
        uk: "Перші формули народжувалися виключно для себе, рідних і близьких подруг — без компромісів у якості сировини та без жодного «маркетингового» компонента.",
        en: "The earliest formulas were compounded strictly for herself, family, and close friends—with zero shortcuts in raw materials.",
      },
      body: {
        uk: "Десятки лабораторних зразків, налаштування сенсорики, легкого вбирання й фізіологічного pH. Коли реактивна, зневоднена шкіра вперше за довгий час стала спокійною й живою, стало зрозуміло: такий чесний догляд потрібен значно ширшому колу людей.",
        en: "Dozens of bench trials followed—calibrating texture, effortless absorption, and physiological pH. Seeing sensitive, stressed skin finally calm and recover made one thing clear: barrier-first skincare deserved to reach far beyond one circle of friends.",
      },
      takeaway: {
        label: { uk: "Підхід", en: "Approach" },
        value: { uk: "Створено як для себе", en: "Formulated Without Shortcuts" },
      },
    },
    {
      num: "04",
      title: { uk: "Ательє у Львові", en: "The Lviv Atelier" },
      shortNote: {
        uk: "Офіційна сертифікація та власна лабораторія малих партій.",
        en: "Official certification and an independent small-batch lab.",
      },
      lead: {
        uk: "Особиста потреба переросла у сертифіковане ботанічне ательє у Львові, де кожна формула створюється з тією ж чесністю, з якої все почалося.",
        en: "That personal necessity evolved into a certified botanical atelier in Lviv—built on the same honesty it started with.",
      },
      body: {
        uk: "Сьогодні ми все так само виготовляємо засоби свіжими малими партіями, проходимо офіційні перевірки стабільності й безпеки, відкриваємо повний склад INCI на кожному флаконі та ставимо спокій і здоров'я шкіри вище за будь-які швидкоплинні тренди.",
        en: "Today every bottle is still compounded in fresh small batches, backed by official safety and stability certification, full INCI transparency, and an unwavering focus on calm, resilient skin over passing trends.",
      },
      takeaway: {
        label: { uk: "Сьогодні", en: "Today" },
        value: { uk: "Малі партії · Повний INCI", en: "Small Batches · Full INCI" },
      },
    },
  ];

  const pillars = [
    {
      icon: FlaskConical,
      num: "01",
      tag: { uk: "Лабораторна розробка", en: "In-House Formulation" },
      image: "/assets/editorial/campaign-ritual.jpg",
      title: { uk: "Авторські формули технолога", en: "Technologist-Authored Formulas" },
      desc: {
        uk: "Кожен крем, сироватка й тонік розроблені сертифікованим технологом Софією Білинською — без контрактних шаблонів і компромісів у концентраціях активів.",
        en: "Every cream, serum, and toner is formulated in-house by certified technologist Sophie Bilynska—zero white-label bases or diluted actives.",
      },
      detail: {
        uk: "Рецептура кожного засобу створюється з нуля у власній лабораторії у Львові: від підбору pH і синергії емульгаторів до фінальної сенсорики текстури на шкірі. Ми не купуємо готові бази й не знижуємо робочі відсотки активів заради собівартості.",
        en: "Each recipe is engineered from scratch in our Lviv lab—from pH calibration and emulsifier synergy to final skin-feel. We never buy white-label bases or dilute active percentages to cut corners.",
      },
      metrics: [
        { label: { uk: "Рецептури", en: "Recipes" }, value: "100% In-House" },
        { label: { uk: "Контроль pH", en: "pH Control" }, value: "4.8 – 5.5" },
      ],
    },
    {
      icon: Leaf,
      num: "02",
      tag: { uk: "Ботанічна екстракція", en: "Botanical Extraction" },
      image: "/assets/editorial/journal-actives.jpg",
      title: { uk: "100% еко-складники & CO₂-екстракти", en: "100% Eco & CO₂ Extracts" },
      desc: {
        uk: "Використовуємо надкритичні CO₂-екстракти, біоферментовану гіалуронову кислоту, холоднопресовані рослинні олії та делікатні рослинні ПАР.",
        en: "Supercritical CO₂ botanical extracts, bio-fermented hyaluronic acid, cold-pressed plant oils, and mild plant-derived cleansers.",
      },
      detail: {
        uk: "Надкритична CO₂-екстракція відбувається без нагрівання й хімічних розчинників, тому екстракти зберігають максимум живих поліфенолів, вітамінів та ліпідів. У поєднанні з м'якими рослинними ПАР формули працюють без подразнення бар'єру.",
        en: "Supercritical CO₂ extraction runs without heat or harsh solvents, preserving maximum polyphenols, vitamins, and lipids. Paired with mild plant surfactants, formulas perform without stressing the barrier.",
      },
      metrics: [
        { label: { uk: "Екстракція", en: "Extraction" }, value: "Cold CO₂" },
        { label: { uk: "Походження", en: "Origin" }, value: "Eco Certified" },
      ],
    },
    {
      icon: Award,
      num: "03",
      tag: { uk: "Протокол безпеки", en: "Safety Protocol" },
      image: "/assets/products/serum-gel.jpg",
      title: { uk: "Офіційна сертифікація", en: "Certified Quality Standards" },
      desc: {
        uk: "Косметика проходить лабораторні перевірки безпеки й стабільності. Повний прозорий склад INCI вказаний на кожному флаконі та на сайті.",
        en: "Every product is certified and stability-tested with complete, transparent INCI labeling both on the vessel and online.",
      },
      detail: {
        uk: "Кожна позиція в каталозі має офіційні висновки державної санітарно-епідеміологічної експертизи та проходить тести на мікробіологічну стабільність. Жодних прихованих віддушок чи неповних списків — повний INCI завжди відкритий.",
        en: "Every catalog formula holds official safety certification and undergoes microbiological and stability testing. No hidden fragrance blends or partial disclosures—full INCI is always transparent.",
      },
      metrics: [
        { label: { uk: "Маркування", en: "Disclosure" }, value: "Full INCI" },
        { label: { uk: "Перевірка", en: "Testing" }, value: "Lab Verified" },
      ],
    },
    {
      icon: ShieldCheck,
      num: "04",
      tag: { uk: "Виробництво у Львові", en: "Lviv Compounding" },
      image: "/assets/editorial/campaign-giftset.jpg",
      title: { uk: "Свіжість малих партій", en: "Small-Batch Freshness" },
      desc: {
        uk: "Виготовляємо невеликими партіями у Львові, щоб ви отримували живі, максимально ефективні формули, а не товар після річного зберігання.",
        en: "Compounded in small Lviv batches so every bottle arrives fresh and potent rather than sitting in a warehouse.",
      },
      detail: {
        uk: "Замість багатотисячних складських запасів ми варимо лімітовані партії кожні кілька тижнів. Це дозволяє зберігати високу активність антиоксидантів і натуральних олій та використовувати лише делікатні «зелені» консерванти.",
        en: "Instead of warehousing thousands of bottles, we compound limited batches every few weeks. This preserves antioxidant and plant-oil potency while keeping preservation minimal and gentle.",
      },
      metrics: [
        { label: { uk: "Локація", en: "Location" }, value: "Lviv · UA" },
        { label: { uk: "Партії", en: "Batches" }, value: "Small-Scale" },
      ],
    },
  ];

  const evolution = [
    {
      step: "01",
      status: { uk: "Архів · Знято з виробництва", en: "Archive · Discontinued" },
      archived: true,
      image: "/assets/products/scrub-soap.jpg",
      title: {
        uk: "Крафтове мило холодним способом",
        en: "Cold-Process Artisan Soaps",
      },
      desc: {
        uk: "5–6 авторських видів ботанічного мила на рослинних оліях та глинах. Саме ці перші партії сформували нашу філософію чистих складників і ручної роботи, перш ніж ми свідомо зосередилися на більш ефективному догляді.",
        en: "5–6 signature botanical soaps crafted with plant oils and clays. These early batches shaped our clean-ingredient philosophy before we retired soapmaking to focus on higher-efficacy skincare.",
      },
      story: {
        uk: "Усе починалося з невеликих партій мила холодного способу, яке дозрівало по 4–6 тижнів на дерев'яних стелажах. Ми тестували різні комбінації рослинних олій, глин та ефірних екстрактів, вивчаючи, як шкіра реагує на мінімалістичні, чисті склади. Згодом ми свідомо закрили цю лінійку, щоб направити всю увагу лабораторії на фізіологічний догляд із клінічно відчутним результатом.",
        en: "It all began with small cold-process soap batches cured for 4–6 weeks on wooden racks. Testing pure plant oils, clays, and botanical infusions taught us how skin responds to minimalist formulations. We eventually retired soapmaking so our lab could focus entirely on high-efficacy, barrier-first skincare.",
      },
      highlights: [
        {
          label: { uk: "Формат", en: "Format" },
          value: { uk: "5–6 видів · Холодний спосіб", en: "5–6 Variants · Cold Process" },
        },
        {
          label: { uk: "Статус", en: "Status" },
          value: { uk: "Архів бренду", en: "Brand Archive" },
        },
      ],
    },
    {
      step: "02",
      status: { uk: "Основа колекції", en: "Core Collection" },
      archived: false,
      image: "/assets/editorial/campaign-ritual.jpg",
      title: {
        uk: "Ботанічний догляд для обличчя",
        en: "Targeted Botanical Facial Care",
      },
      desc: {
        uk: "Перехід до біоактивних формул із надкритичними CO₂-екстрактами, гіалуроновою та бурштиновою кислотами — делікатне очищення, тонізація та щоденне відновлення бар'єру шкіри.",
        en: "Transition to bioactive formulas powered by supercritical CO₂ extracts, hyaluronic and succinic acids—gentle cleansing, toning, and daily barrier restoration.",
      },
      story: {
        uk: "На цьому етапі сформувалося серце Sophie Bilynska Cosmetics: чотириступеневий щоденний ритуал очищення, тонізації, глибокого зволоження та захисту бар'єру. Кожен засіб розроблявся так, щоб доповнювати сусідній — без конфлікту активів, перевантаження шкіри та зайвих кроків.",
        en: "This chapter shaped the core of Sophie Bilynska Cosmetics: a cohesive daily ritual spanning gentle cleansing, toning, deep hydration, and lipid barrier support. Every formula was engineered to layer effortlessly with the next—zero active conflicts or filler steps.",
      },
      highlights: [
        {
          label: { uk: "Ключові активи", en: "Key Actives" },
          value: { uk: "CO₂-екстракти · Гіалурон · Янтарна к-та", en: "CO₂ Extracts · Hyaluronic · Succinic" },
        },
        {
          label: { uk: "Фокус", en: "Focus" },
          value: { uk: "Щоденний ритуал обличчя", en: "Daily Facial Ritual" },
        },
      ],
    },
    {
      step: "03",
      status: { uk: "Актуальна колекція", en: "Current Collection" },
      archived: false,
      image: "/assets/editorial/campaign-giftset.jpg",
      title: {
        uk: "Ритуали для обличчя, тіла та волосся",
        en: "Face, Body & Hair Rituals",
      },
      desc: {
        uk: "Повноцінна сертифікована лінійка у малих партіях, включно з делікатним доглядом для тіла та ботанічним шампунем — плюс нові формули в лабораторному тестуванні.",
        en: "A complete certified small-batch line spanning face, gentle body rituals, and botanical hair care—with new formulas continuously tested in our lab.",
      },
      story: {
        uk: "Сьогодні ательє охоплює повноцінний догляд з голови до п'ят: від делікатної пінки для інтимної гігієни й живильного крему для тіла до м'якого ботанічного шампуню. Усі формули залишаються в малих партіях зі 100% прозорим INCI, а в лабораторії у Львові вже проходять стабілізаційні тести наступні релізи.",
        en: "Today the atelier spans head-to-toe care—from ultra-mild intimate cleansing and replenishing body emulsions to botanical hair care. Every bottle remains small-batch with transparent INCI, while new formulas undergo stability testing in our Lviv lab.",
      },
      highlights: [
        {
          label: { uk: "Категорії", en: "Categories" },
          value: { uk: "Обличчя · Тіло · Волосся", en: "Face · Body · Hair" },
        },
        {
          label: { uk: "Лабораторія", en: "Lab Pipeline" },
          value: { uk: "Нові формули у тестуванні", en: "New Formulas in Testing" },
        },
      ],
    },
  ];

  const activeOrigin = originChapters[activeOriginIdx];
  const activePillar = pillars[activePillarIdx];

  return (
    <div className="bg-parchment text-ink">
      {/* ================================================================
          CHAPTER 1: EDITORIAL OPENING + FULL-BLEED CINEMATIC REEL
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="bg-parchment sb-page-top"
      >
        <div className="sb-container">
          {/* Monumental single-line display headline */}
          <h1 className="sb-page-title font-bold text-ink uppercase lg:pb-4">
            {prefersReducedMotion ? (
              lang === "uk"
                ? "Чесна та ботанічна косметика у Львові"
                : "Honest Botanical Skincare in Lviv"
            ) : (
              <CurtainReveal delay={0.08}>
                {lang === "uk"
                  ? "Чесна та ботанічна косметика у Львові"
                  : "Honest Botanical Skincare in Lviv"}
              </CurtainReveal>
            )}
          </h1>

          {/* Mobile/tablet Editorial Manifesto Split (untouched below lg) */}
          <motion.div
            initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
            animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.16, ease: LUXURY_EASE }}
            className="grid gap-8 pt-6 pb-8 sm:pt-7 sm:pb-10 lg:hidden"
          >
            <div className="grid grid-cols-3 gap-4">
              {heroFacts.map((fact) => (
                <div key={fact.value} className="border-l border-line pl-3.5 first:border-l-0 first:pl-0">
                  <p className="font-display text-(length:--sb-font-lead) font-bold tracking-[0.04em] text-ink uppercase tabular-nums sm:text-(length:--sb-font-card-title)">
                    {fact.value}
                  </p>
                  <p className="mt-1 sb-meta text-muted">
                    {fact.label[lang]}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-(length:--sb-font-lead) leading-relaxed text-ink/82">
              {t("home.atelierBody")}
            </p>
          </motion.div>
        </div>

        {/* Full-Bleed Auto-Advancing Atelier Reel (desktop fits 100svh with manifesto overlaid cleanly on top scrim) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.75, delay: 0.16, ease: LUXURY_EASE }}
          onMouseEnter={() => setIsCarouselPaused(true)}
          onMouseLeave={() => setIsCarouselPaused(false)}
          className="relative aspect-[16/10] w-full overflow-hidden rounded-none bg-ink sm:aspect-[16/9] lg:aspect-auto lg:h-[calc(100svh-182px)] lg:min-h-[460px] lg:max-h-[760px]"
          aria-roledescription="carousel"
          aria-label={
            lang === "uk"
              ? "Галерея ательє Sophie Bilynska"
              : "Sophie Bilynska Atelier Gallery"
          }
        >
          <AnimatePresence initial={false}>
            <motion.img
              key={ATELIER_SLIDES[activeSlide].src}
              src={assetPath(ATELIER_SLIDES[activeSlide].src)}
              srcSet={imageSrcSet(assetPath(ATELIER_SLIDES[activeSlide].src))}
              sizes="100vw"
              alt={ATELIER_SLIDES[activeSlide].alt[lang]}
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.045 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 0.9, ease: LUXURY_EASE },
                scale: { duration: SLIDE_DURATION_MS / 1000 + 0.6, ease: "linear" },
              }}
              className="absolute inset-0 h-full w-full object-cover will-change-transform"
            />
          </AnimatePresence>

          {/* Desktop-only top gradient scrim + crisp pearl-white manifesto overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-[5] hidden h-56 bg-gradient-to-b from-ink/75 via-ink/38 to-transparent lg:block"
          />
          <motion.div
            initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
            animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.16, ease: LUXURY_EASE }}
            className="sb-container pointer-events-none absolute inset-x-0 top-0 z-10 hidden grid-cols-12 items-start gap-12 pt-7 text-pearl sb-shadow-text-soft lg:grid"
          >
            <div className="col-span-5 grid grid-cols-3 gap-6">
              {heroFacts.map((fact) => (
                <div
                  key={fact.value}
                  className="border-l border-pearl/35 pl-4 first:border-l-0 first:pl-0"
                >
                  <p className="font-display text-(length:--sb-font-card-title) font-bold tracking-[0.04em] text-pearl uppercase tabular-nums">
                    {fact.value}
                  </p>
                  <p className="mt-1 text-(length:--sb-font-label) leading-snug text-pearl/88">
                    {fact.label[lang]}
                  </p>
                </div>
              ))}
            </div>

            <p className="col-span-7 sb-lead text-pearl/95">
              {t("home.atelierBody")}
            </p>
          </motion.div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent sm:h-36" />

          <div className="sb-container absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 pb-5 sm:flex-row sm:items-end sm:justify-between sm:pb-7 lg:pb-8">
            <div className="flex items-center gap-3 text-pearl">
              <span className="h-[1.5px] w-5 bg-aqua" aria-hidden="true" />
              <span className="sb-meta font-semibold tracking-[0.16em] text-aqua uppercase tabular-nums">
                {ATELIER_SLIDES[activeSlide].num} / 0{ATELIER_SLIDES.length}
              </span>
              <span className="text-pearl/35" aria-hidden="true">·</span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={ATELIER_SLIDES[activeSlide].num}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="sb-meta font-medium tracking-[0.14em] text-pearl/92 uppercase"
                >
                  {ATELIER_SLIDES[activeSlide].caption[lang]}
                </motion.span>
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-2" role="tablist" aria-label={lang === "uk" ? "Слайди ательє" : "Atelier slides"}>
              {ATELIER_SLIDES.map((slide, idx) => {
                const isCurrent = idx === activeSlide;
                return (
                  <button
                    key={slide.num}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`${slide.num} ${slide.caption[lang]}`}
                    onClick={() => setActiveSlide(idx)}
                    className="group relative flex h-6 w-10 items-center sm:w-14"
                  >
                    <span className="relative h-[2px] w-full overflow-hidden rounded-none bg-pearl/25 transition-colors group-hover:bg-pearl/45">
                      {isCurrent && (
                        <motion.span
                          key={`${slide.num}-${isCarouselPaused ? "paused" : "play"}`}
                          initial={{ scaleX: isCarouselPaused ? 1 : 0 }}
                          animate={{ scaleX: 1 }}
                          transition={
                            prefersReducedMotion || isCarouselPaused
                              ? { duration: 0 }
                              : { duration: SLIDE_DURATION_MS / 1000, ease: "linear" }
                          }
                          className="absolute inset-0 origin-left bg-aqua"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      </section>

      {/* ================================================================
          CHAPTER 2: INTERACTIVE BRAND ORIGIN STORY (01–04 CHAPTER SWITCHER)
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="bg-parchment py-11 sm:py-14 lg:pt-12 lg:pb-24"
      >
        <div className="sb-container">
          <div className="mb-8 flex items-center justify-between gap-4 border-b border-line pb-4 sm:mb-10 lg:mb-10">
            <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
              <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
              <span>
                {lang === "uk"
                  ? "Історія бренду · Від ідеї до реалізації"
                  : "Brand Origin · From Idea to Reality"}
              </span>
            </p>
            <span className="hidden sb-meta font-medium tracking-[0.16em] text-muted uppercase tabular-nums sm:inline">
              {activeOrigin.num} / 0{originChapters.length} — ORIGIN
            </span>
          </div>

          <div
            onMouseEnter={() => setIsOriginPaused(true)}
            onMouseLeave={() => setIsOriginPaused(false)}
            className="grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-16 xl:gap-20"
          >
            {/* Left Column: Headline + Interactive Auto-Cycling 01–04 Journey Milestones */}
            <div className="lg:col-span-5">
              <h2 className="sb-section-title font-bold text-ink uppercase">
                {lang === "uk"
                  ? "Усе почалося з пошуку догляду, якому можна довіряти"
                  : "It Began With a Search for Skincare You Can Trust"}
              </h2>

              <ol
                role="tablist"
                aria-label={lang === "uk" ? "Етапи історії бренду" : "Brand origin chapters"}
                className="mt-9 border-l border-line sm:mt-11"
              >
                {originChapters.map((step, idx) => {
                  const isActive = activeOriginIdx === idx;
                  return (
                    <li key={step.num} role="presentation" className="relative">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveOriginIdx(idx)}
                        onFocus={() => setActiveOriginIdx(idx)}
                        onClick={() => setActiveOriginIdx(idx)}
                        className="group relative block w-full py-3.5 pl-6 text-left transition-colors duration-[var(--motion-medium)]"
                      >
                        {/* Active vertical progress bar overlapping the timeline rule */}
                        {isActive && (
                          <motion.span
                            key={`${step.num}-${isOriginPaused ? "paused" : "play"}`}
                            aria-hidden="true"
                            initial={{ scaleY: isOriginPaused || prefersReducedMotion ? 1 : 0 }}
                            animate={{ scaleY: 1 }}
                            transition={
                              isOriginPaused || prefersReducedMotion
                                ? { duration: 0 }
                                : { duration: ORIGIN_DURATION_MS / 1000, ease: "linear" }
                            }
                            className="pointer-events-none absolute inset-y-0 -left-px w-[2px] origin-top bg-[var(--sb-aqua-light)]"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`absolute top-5 -left-[3.5px] h-1.5 w-1.5 rounded-none transition-colors duration-[var(--motion-medium)] ${
                            isActive ? "bg-[var(--sb-aqua-light)]" : "bg-line-strong group-hover:bg-accent"
                          }`}
                        />

                        <div className="flex items-baseline gap-2.5">
                          <span
                            className={`sb-meta font-semibold tracking-[0.16em] uppercase tabular-nums transition-colors ${
                              isActive ? "text-accent" : "text-muted group-hover:text-accent"
                            }`}
                          >
                            {step.num}
                          </span>
                          <span
                            className={`font-display sb-body font-bold tracking-[0.06em] uppercase transition-colors ${
                              isActive ? "text-ink" : "text-ink-soft group-hover:text-ink"
                            }`}
                          >
                            {step.title[lang]}
                          </span>
                        </div>
                        <p className="mt-1 sb-body-secondary text-muted">
                          {step.shortNote[lang]}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Right Column: Dynamic Editorial Narrative for the Selected 01–04 Stage */}
            <div className="flex flex-col justify-between lg:col-span-7 lg:min-h-[420px] lg:pl-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeOrigin.num}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="max-w-[62ch]"
                >
                  <p className="eyebrow inline-flex items-center gap-2.5 text-accent tabular-nums">
                    <span className="h-[1.5px] w-5 bg-aqua" aria-hidden="true" />
                    <span>
                      {activeOrigin.num} · {activeOrigin.title[lang]}
                    </span>
                  </p>

                  <p className="mt-5 sb-subsection-title font-semibold text-ink">
                    {activeOrigin.lead[lang]}
                  </p>

                  <p className="mt-6 text-(length:--sb-font-lead) leading-[1.8] text-muted">
                    {activeOrigin.body[lang]}
                  </p>

                  <div className="mt-8 border-l-2 border-aqua pl-4">
                    <p className="sb-meta font-semibold tracking-[0.14em] text-muted uppercase">
                      {activeOrigin.takeaway.label[lang]}
                    </p>
                    <p className="mt-1 font-display sb-body font-bold tracking-[0.06em] text-ink uppercase">
                      {activeOrigin.takeaway.value[lang]}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="mt-10 flex max-w-[62ch] flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                <div>
                  <p className="font-display sb-body font-bold tracking-[0.12em] text-ink uppercase">
                    Sophie Bilynska
                  </p>
                  <p className="mt-0.5 sb-meta tracking-[0.12em] text-muted uppercase">
                    {lang === "uk"
                      ? "Засновниця та сертифікований технолог"
                      : "Founder & Certified Technologist"}
                  </p>
                </div>
                <span className="sb-meta font-semibold tracking-[0.16em] text-accent uppercase tabular-nums">
                  LVIV · UKRAINE
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 3: FULL-BLEED DARK FOUNDER'S MANIFESTO INTERLUDE
         ================================================================ */}
      <section
        data-header-theme="navy"
        className="bg-ink sb-section-editorial text-pearl"
      >
        <div className="sb-container">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.6, ease: LUXURY_EASE }}
            className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-12"
          >
            <div className="lg:col-span-4">
              <p className="eyebrow border-l-2 border-aqua pl-3 text-aqua">
                {lang === "uk" ? "Слово засновниці" : "Founder's Note"}
              </p>
              <p className="mt-5 sb-label font-semibold tracking-[0.18em] text-pearl/70 uppercase">
                Sophie Bilynska
              </p>
              <p className="mt-1 sb-label tracking-[0.12em] text-pearl/70 uppercase">
                {lang === "uk" ? "Сертифікований технолог · Львів" : "Certified Technologist · Lviv"}
              </p>
            </div>

            <div className="lg:col-span-8">
              <blockquote className="sb-section-title-compact font-semibold text-pearl">
                {lang === "uk"
                  ? "«Справжній догляд не маскує шкіру — він повертає їй спокій, природний бар'єр і власне сяйво.»"
                  : "“True skincare never masks the skin — it restores calm, strengthens the barrier, and reveals your natural radiance.”"}
              </blockquote>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 4: THE FOUR LABORATORY STANDARDS (STICKY EDITORIAL SPLIT)
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="bg-parchment sb-section-editorial"
      >
        <div className="sb-container">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:mb-12 lg:mb-16 lg:flex-row lg:items-end">
            <div>
              <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Стандарти лабораторії"
                    : "Laboratory Standards"}
                </span>
              </p>
              <h2 className="mt-3 sb-section-title font-bold text-ink uppercase">
                {lang === "uk"
                  ? "Чотири принципи кожної формули"
                  : "Four Principles Behind Every Formula"}
              </h2>
            </div>
            <p className="max-w-sm sb-label tracking-[0.14em] text-muted uppercase">
              {lang === "uk"
                ? "Наведіть або оберіть принцип, щоб побачити деталі"
                : "Hover or select a principle to inspect the craft"}
            </p>
          </div>

          {/* Desktop (lg+): Left sticky visual + Right interactive typographic list */}
          <div className="hidden lg:grid lg:grid-cols-12 lg:items-start lg:gap-14 xl:gap-20">
            <div className="sticky top-28 lg:col-span-5">
              <div className="relative aspect-[4/5] max-h-[calc(100svh-140px)] w-full overflow-hidden rounded-none bg-paper">
                <AnimatePresence initial={false}>
                  <motion.img
                    key={activePillar.image}
                    src={assetPath(activePillar.image)}
                    srcSet={imageSrcSet(assetPath(activePillar.image))}
                    sizes="(min-width: 1024px) 50vw, 92vw"
                    alt={activePillar.title[lang]}
                    initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.65, ease: LUXURY_EASE }}
                    className="absolute inset-0 h-full w-full object-cover will-change-transform"
                  />
                </AnimatePresence>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                <span className="eyebrow inline-flex items-center gap-2 text-accent tabular-nums">
                  <span>
                    {activePillar.num} / 0{pillars.length}
                  </span>
                  <span className="text-line-strong" aria-hidden="true">·</span>
                  <span className="text-muted">{activePillar.tag[lang]}</span>
                </span>
                <div className="flex items-center gap-5">
                  {activePillar.metrics.map((m) => (
                    <span
                      key={m.value}
                      className="sb-meta font-semibold tracking-[0.12em] text-ink uppercase tabular-nums"
                    >
                      {m.value}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="divide-y divide-line border-y border-line lg:col-span-7">
              {pillars.map((p, idx) => {
                const isActive = activePillarIdx === idx;
                return (
                  <article
                    key={p.num}
                    role="button"
                    tabIndex={0}
                    onMouseEnter={() => setActivePillarIdx(idx)}
                    onFocus={() => setActivePillarIdx(idx)}
                    onClick={() => setActivePillarIdx(idx)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActivePillarIdx(idx);
                      }
                    }}
                    className="group relative cursor-pointer py-8 outline-none transition-colors duration-[var(--motion-medium)] lg:py-9"
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-y-6 left-0 w-[2px] bg-aqua transition-opacity duration-[var(--motion-medium)] ${
                        isActive ? "opacity-100" : "opacity-0"
                      }`}
                    />

                    <div
                      className={`transition-all duration-[var(--motion-medium)] ${
                        isActive ? "pl-5" : "pl-0"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`eyebrow tabular-nums transition-colors ${
                              isActive ? "text-accent" : "text-muted"
                            }`}
                          >
                            {p.num}
                          </span>
                          <span className="h-px w-4 bg-line-strong" aria-hidden="true" />
                          <p.icon
                            className={`h-4 w-4 transition-colors ${
                              isActive ? "text-accent" : "text-muted"
                            }`}
                            strokeWidth={1.6}
                          />
                        </div>
                        <span className="sb-meta font-semibold tracking-[0.14em] text-muted uppercase">
                          {p.tag[lang]}
                        </span>
                      </div>

                      <h3
                        className={`mt-4 font-display text-(length:--sb-font-subsection-title) leading-[1.12] font-bold tracking-[-0.015em] uppercase transition-colors ${
                          isActive ? "text-ink" : "text-ink-soft hover:text-ink"
                        }`}
                      >
                        {p.title[lang]}
                      </h3>
                      <p className="mt-3 max-w-2xl sb-body-secondary text-muted">
                        {p.desc[lang]}
                      </p>

                      <AnimatePresence initial={false}>
                        {isActive && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.34, ease: LUXURY_EASE }}
                            className="overflow-hidden"
                          >
                            <p className="mt-4 max-w-2xl border-l border-line-strong pl-4 text-(length:--sb-font-body) leading-relaxed text-ink/75">
                              {p.detail[lang]}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Mobile / Tablet (< lg): Frameless hairline accordion */}
          <div className="divide-y divide-line border-y border-line lg:hidden">
            {pillars.map((p, idx) => {
              const isOpen = activeMobileIdx === idx;
              return (
                <div key={p.num} className="py-6">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setActiveMobileIdx(isOpen ? null : idx)}
                    className="flex w-full items-start justify-between gap-4 text-left"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="eyebrow text-accent tabular-nums">{p.num}</span>
                        <span className="h-px w-4 bg-line-strong" aria-hidden="true" />
                        <p.icon className="h-4 w-4 text-accent" strokeWidth={1.6} />
                      </div>
                      <h3 className="mt-3 font-display text-(length:--sb-font-card-title) leading-[1.15] font-bold tracking-[-0.015em] text-ink uppercase">
                        {p.title[lang]}
                      </h3>
                      <p className="mt-2.5 text-(length:--sb-font-body) leading-relaxed text-muted">
                        {p.desc[lang]}
                      </p>
                    </div>
                    <ChevronDown
                      className={`mt-1 h-4 w-4 shrink-0 text-muted transition-transform duration-[var(--motion-medium)] ${
                        isOpen ? "rotate-180 text-accent" : ""
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.32, ease: LUXURY_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="mt-5">
                          <div className="overflow-hidden rounded-none bg-paper">
                            <img
                              src={assetPath(p.image)}
                              srcSet={imageSrcSet(assetPath(p.image))}
                              sizes="(min-width: 1024px) 34vw, 92vw"
                              alt={p.title[lang]}
                              className="aspect-[16/10] w-full object-cover"
                            />
                          </div>
                          <p className="mt-4 text-(length:--sb-font-body) leading-relaxed text-ink/80">
                            {p.detail[lang]}
                          </p>
                          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-3">
                            {p.metrics.map((m) => (
                              <span
                                key={m.value}
                                className="sb-meta font-semibold tracking-[0.12em] text-ink uppercase tabular-nums"
                              >
                                <span className="text-muted">{m.label[lang]}: </span>
                                {m.value}
                              </span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 4: EVOLUTION & FORMULA ARCHIVE (WARM PORCELAIN BAND)
         ================================================================ */}
      <section
        data-header-theme="paper"
        className="bg-paper sb-section-editorial"
      >
        <div className="sb-container">
          <div className="flex flex-col justify-between gap-6 border-b border-line pb-7 lg:flex-row lg:items-end lg:pb-10">
            <div className="max-w-2xl">
              <p className="eyebrow inline-flex items-center gap-2 text-accent">
                <Archive className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {lang === "uk"
                    ? "Еволюція ательє · Архів формул"
                    : "Atelier Evolution · Formula Archive"}
                </span>
              </p>
              <h2 className="mt-3 sb-section-title font-bold text-ink uppercase">
                {lang === "uk"
                  ? "Як зростали наші формули"
                  : "How Our Formulas Evolved"}
              </h2>
              <p className="mt-3 text-(length:--sb-font-body) leading-relaxed text-muted sm:text-(length:--sb-font-lead)">
                {lang === "uk"
                  ? "За кілька років лабораторія у Львові пройшла шлях від перших крафтових партій мила до сертифікованої ботанічної космецевтики. У каталозі ми тримаємо лише актуальні формули, а тут зберігаємо історію того, з чого все починалося."
                  : "Over the years, our Lviv lab grew from early small-batch artisan soaps into certified botanical skincare. Our catalog stays focused on current formulas, while this archive honors where it all began."}
              </p>
            </div>

            <Link
              href="/catalog?category=body"
              className="group inline-flex shrink-0 items-center gap-2 self-start sb-label font-semibold tracking-[0.16em] text-ink uppercase transition-colors hover:text-accent lg:self-end"
            >
              <span className="border-b border-ink/35 pb-0.5 transition-colors group-hover:border-accent">
                {lang === "uk"
                  ? "Актуальний догляд для тіла"
                  : "Explore Current Body Care"}
              </span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-[var(--motion-medium)] group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Frameless Magazine Chronology: 3 open editorial rows separated by hairlines (zero tiles/boxes) */}
          <div className="divide-y divide-line border-b border-line">
            {evolution.map((item) => (
              <motion.article
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.55, ease: LUXURY_EASE }}
                className="group grid gap-6 py-10 sm:py-12 lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-16"
              >
                {/* Col 1–2: Architectural Numeral + Status */}
                <div className="flex items-baseline justify-between gap-4 lg:col-span-2 lg:flex-col lg:items-start lg:justify-start lg:gap-3">
                  <span className="font-display text-(length:--sb-font-section-title-compact) leading-none font-bold tracking-[-0.03em] text-ink/18 tabular-nums transition-colors duration-[var(--motion-medium)] group-hover:text-accent lg:text-(length:--sb-font-section-title)">
                    {item.step}
                  </span>
                  <span
                    className={`sb-meta font-semibold tracking-[0.14em] uppercase ${
                      item.archived ? "text-muted" : "text-accent"
                    }`}
                  >
                    {item.status[lang]}
                  </span>
                </div>

                {/* Col 3–7: Title, Description, Editorial Story & Inline Specs */}
                <div className="lg:col-span-6 lg:pr-4">
                  <h3 className="font-display text-(length:--sb-font-subsection-title) leading-[1.12] font-bold tracking-[-0.015em] text-ink uppercase">
                    {item.title[lang]}
                  </h3>
                  <p className="mt-3.5 text-(length:--sb-font-body) leading-relaxed text-ink/82">
                    {item.desc[lang]}
                  </p>
                  <p className="mt-3 text-(length:--sb-font-body) leading-relaxed text-muted">
                    {item.story[lang]}
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-6 border-t border-line pt-4">
                    {item.highlights.map((h) => (
                      <div key={h.label.en}>
                        <p className="sb-meta font-semibold tracking-[0.14em] text-muted uppercase">
                          {h.label[lang]}
                        </p>
                        <p className="mt-1 font-display sb-label font-bold tracking-[0.05em] text-ink uppercase">
                          {h.value[lang]}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Col 8–12: Crisp Frameless Editorial Photography */}
                <div className="overflow-hidden rounded-none bg-parchment lg:col-span-4">
                  <img
                    src={assetPath(item.image)}
                    srcSet={imageSrcSet(assetPath(item.image))}
                    sizes="(min-width: 1024px) 34vw, 92vw"
                    alt={item.title[lang]}
                    loading="lazy"
                    decoding="async"
                    className={`aspect-[16/10] w-full object-cover transition-all duration-[var(--motion-cinematic)] ease-out group-hover:scale-[1.03] ${
                      item.archived ? "grayscale-[25%] group-hover:grayscale-0" : ""
                    }`}
                  />
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 5: CLOSING INVITATION TO RITUAL (CLEAN PARCHMENT BEFORE DARK FOOTER)
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="border-t border-line bg-parchment sb-section-editorial"
      >
        <div className="sb-container">
          <div className="grid items-end gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk" ? "Ваш персональний ритуал" : "Your Personal Ritual"}
                </span>
              </p>
              <h2 className="mt-3 sb-section-title font-bold text-ink uppercase">
                {lang === "uk"
                  ? "Знайдіть формули для вашого стану шкіри"
                  : "Discover Formulas Calibrated to Your Skin"}
              </h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <Link
                href="/quiz"
                className="btn-tactile inline-flex min-h-[52px] items-center justify-center gap-2.5 bg-ink px-7 py-3.5 sb-label font-bold tracking-[0.16em] text-pearl uppercase hover:bg-aqua hover:text-ink"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{t("home.quizCta")}</span>
              </Link>
              <Link
                href="/catalog"
                className="btn-tactile inline-flex min-h-[52px] items-center justify-center gap-2.5 border border-ink bg-transparent px-7 py-3.5 sb-label font-semibold tracking-[0.16em] text-ink uppercase hover:border-aqua hover:bg-aqua"
              >
                <span>{t("hero.ctaPrimary")}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
