"use client";

import { ArrowRight, ArrowUpRight, Search, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CurtainReveal, LUXURY_EASE } from "@/components/MotionPrimitives";
import { useStore } from "@/context/StoreContext";
import { JOURNAL_ARTICLES, type JournalArticle } from "@/data/journal";
import { imageSrcSet } from "@/lib/responsive-image";

const INITIAL_VISIBLE_COUNT = 9; // 1 Lead Cover + 2 Featured Pair + 6 Archive Index rows
const LOAD_MORE_STEP = 9;

const ALMANAC_NOTES = [
  {
    num: "01",
    topic: { uk: "Традиція та спадщина", en: "Botanical Heritage" },
    title: {
      uk: "Галицька аптекарська традиція",
      en: "Galician Apothecary Heritage",
    },
    body: {
      uk: "У Львові ще з XVII століття поєднували аптечну точність і місцеве травознавство: настої ромашки, календули та липи готували малими порціями під сезон. Ми перенесли цей принцип у сучасну лабораторію, замінивши виварювання на холодну CO₂-екстракцію.",
      en: "Since the 17th century, Lviv apothecaries paired pharmaceutical rigor with local herbalism—preparing chamomile, calendula, and linden infusions seasonally in small batches. Our lab carries that ethos forward with cold supercritical CO₂ extraction.",
    },
  },
  {
    num: "02",
    topic: { uk: "Хімія інгредієнтів", en: "Ingredient Science" },
    title: {
      uk: "Фізіологічний pH 4.8–5.5",
      en: "Physiological pH 4.8–5.5",
    },
    body: {
      uk: "Здорова шкіра має слабокислу гідроліпідну мантію, яка стримує запалення й утримує вологу. Лужні очищувачі руйнують її за секунди, тому всі наші формули відкалібровані під природний pH бар'єру.",
      en: "Healthy skin relies on a mildly acidic hydrolipidic mantle to keep calm and retain moisture. Alkaline cleansers strip it in seconds, which is why every formula we compound is calibrated to your natural barrier pH.",
    },
  },
  {
    num: "03",
    topic: { uk: "Ритуал догляду", en: "Daily Ritual" },
    title: {
      uk: "Правило трьох хвилин після вмивання",
      en: "The Three-Minute Moisture Rule",
    },
    body: {
      uk: "Найбільша втрата вологи відбувається одразу після контакту з водою. Нанесення тоніка та гіалуронової сироватки на ще злегка вологу шкіру у перші 3 хвилини підвищує зволоженість рогового шару майже вдвічі.",
      en: "Transepidermal water loss spikes right after cleansing. Pressing toner and hyaluronic serum onto still-damp skin within three minutes locks in hydration far more effectively than applying cream to dry skin.",
    },
  },
  {
    num: "04",
    topic: { uk: "Свіжість активів", en: "Active Potency" },
    title: {
      uk: "Чому холоднопресовані олії не терплять полиць",
      en: "Why Cold-Pressed Oils Demand Freshness",
    },
    body: {
      uk: "Нерафіновані рослинні олії мигдалю, ши та виноградної кісточки багаті на токофероли й жирні кислоти, але чутливі до тривалого зберігання. Малі партії гарантують, що ви наносите живі антиоксиданти, а не окислену базу.",
      en: "Unrefined almond, shea, and grapeseed oils are rich in tocopherols and fatty acids, yet lose potency sitting in warehouses. Small-batch compounding ensures every jar delivers live antioxidants rather than tired bases.",
    },
  },
] as const;

export function JournalListClient({
  articles = JOURNAL_ARTICLES,
}: {
  articles?: JournalArticle[];
}) {
  const { lang, t } = useStore();
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleLimit, setVisibleLimit] = useState<number>(INITIAL_VISIBLE_COUNT);
  const [activeNoteIdx, setActiveNoteIdx] = useState<number>(0);

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category[lang]))),
    [articles, lang]
  );

  // If user switches language while a category is selected, fall back cleanly to "all"
  const effectiveCat =
    selectedCat === "all" || categories.includes(selectedCat)
      ? selectedCat
      : "all";

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      if (effectiveCat !== "all" && a.category[lang] !== effectiveCat) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = [
        a.title.uk,
        a.title.en,
        a.excerpt.uk,
        a.excerpt.en,
        a.category.uk,
        a.category.en,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [articles, effectiveCat, lang, normalizedQuery]);

  const isSearching = normalizedQuery.length > 0;
  const displayed = filtered.slice(0, visibleLimit);
  const hasMore = filtered.length > visibleLimit;

  // Editorial magazine hierarchy ONLY on "All" (not searching):
  // All filtered categories & search use the unified numbered Archive Index (zero layout jumping)
  const useEditorialHierarchy =
    effectiveCat === "all" && !isSearching && displayed.length >= 3;
  const leadArticle = useEditorialHierarchy ? displayed[0] : null;
  const featuredPair = useEditorialHierarchy ? displayed.slice(1, 3) : [];
  const archiveRows = useEditorialHierarchy ? displayed.slice(3) : displayed;
  const archiveStartOffset = useEditorialHierarchy ? 3 : 0;

  const activeNote = ALMANAC_NOTES[activeNoteIdx];
  const formatIndex = (idx: number) => String(idx + 1).padStart(2, "0");

  const handleSelectCat = (cat: string) => {
    setSelectedCat(cat);
    setVisibleLimit(INITIAL_VISIBLE_COUNT);
  };

  return (
    <div className="bg-parchment text-ink">
      {/* ================================================================
          CHAPTER 1: EDITORIAL MASTHEAD + SCALABLE FILTER & SEARCH BAR
         ================================================================ */}
      <section
        data-header-theme="parchment"
        className="bg-parchment sb-page-top pb-10 sm:pb-16 lg:pb-24"
      >
        <div className="sb-container">
          {/* Compact Single-Line Masthead Title + Subtitle underneath (matching Catalog, Quiz & Atelier) */}
          <div className="pb-3 sm:pb-4">
            <h1 className="sb-page-title font-bold text-ink uppercase lg:whitespace-nowrap">
              <CurtainReveal delay={0.08}>{t("home.journalTitle")}</CurtainReveal>
            </h1>
            <motion.p
              initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
              animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
              transition={{ duration: 0.9, delay: 0.16, ease: LUXURY_EASE }}
              className="mt-2 max-w-3xl text-(length:--sb-font-body) leading-relaxed text-ink-soft/80 sm:text-(length:--sb-font-lead)"
            >
              {lang === "uk"
                ? "Нотатки технолога про біохімію інгредієнтів, відновлення бар'єру шкіри, ботанічні традиції та усвідомлені щоденні ритуали."
                : "Technologist notes on ingredient science, skin barrier repair, botanical heritage, and unhurried daily skincare rituals."}
            </motion.p>
          </div>

          {/* Scalable Navigation Bar: Identical Catalog-style spring underline tabs + Minimalist Inline Search */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: LUXURY_EASE }}
            className="mt-1 flex flex-col justify-between gap-4 md:mt-2 lg:flex-row lg:items-center"
          >
            <div
              role="tablist"
              aria-label={lang === "uk" ? "Рубрики журналу" : "Journal sections"}
              className="no-scrollbar flex max-w-full items-center gap-5 overflow-x-auto lg:gap-7 lg:overflow-visible"
            >
              {[
                { key: "all", label: t("common.all"), count: articles.length },
                ...categories.map((cat) => ({
                  key: cat,
                  label: cat,
                  count: articles.filter((a) => a.category[lang] === cat).length,
                })),
              ].map((tab) => {
                const active = effectiveCat === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    tabIndex={active ? 0 : -1}
                    onClick={() => handleSelectCat(tab.key)}
                    onKeyDown={(e) => {
                      const allKeys = ["all", ...categories];
                      const i = allKeys.indexOf(tab.key);
                      if (i === -1) return;
                      let next: number | null = null;
                      if (e.key === "ArrowRight") next = (i + 1) % allKeys.length;
                      else if (e.key === "ArrowLeft") next = (i - 1 + allKeys.length) % allKeys.length;
                      else if (e.key === "Home") next = 0;
                      else if (e.key === "End") next = allKeys.length - 1;
                      if (next !== null) {
                        e.preventDefault();
                        const nextKey = allKeys[next];
                        handleSelectCat(nextKey);
                        const parent = e.currentTarget.parentElement;
                        const btn = parent?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next];
                        btn?.focus();
                        btn?.scrollIntoView({ behavior: "auto", inline: "nearest", block: "nearest" });
                      }
                    }}
                    className={`relative inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-1.5 sb-label tracking-[0.14em] uppercase transition-colors ${
                      active ? "font-bold text-ink" : "font-medium text-ink-soft hover:text-ink"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`sb-micro font-semibold tabular-nums transition-colors ${
                        active ? "text-accent" : "text-muted"
                      }`}
                    >
                      {tab.count}
                    </span>
                    {active && (
                      <motion.span
                        layoutId="journal-filter-underline"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-none bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Minimalist architectural search field (bottom underline on hover/focus, zero box outline) */}
            <div className="relative flex items-center border-t border-line py-3 lg:w-72 lg:border-t-0 lg:border-l lg:py-0 lg:pl-5">
              <div className="flex w-full items-center border-b-[1.5px] border-transparent py-1.5 transition-colors hover:border-line-strong focus-within:border-accent">
                <Search
                  className="h-3.5 w-3.5 shrink-0 text-muted transition-colors"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  inputMode="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleLimit(INITIAL_VISIBLE_COUNT);
                  }}
                  placeholder={
                    lang === "uk"
                      ? "Пошук за темою чи активом..."
                      : "Search essays or actives..."
                  }
                  aria-label={
                    lang === "uk" ? "Пошук по журналу" : "Search journal essays"
                  }
                  className="w-full bg-transparent px-2.5 sb-body tracking-[0.02em] text-ink placeholder:text-[var(--sb-text-placeholder)] focus:outline-none focus-visible:outline-none"
                />
              </div>
            </div>
          </motion.div>

          {/* Search status strip */}
          {isSearching && (
            <div className="flex items-center justify-between border-b border-line py-4 sb-label text-muted">
              <span className="tracking-[0.12em] uppercase tabular-nums">
                {lang === "uk"
                  ? `Знайдено публікацій: ${filtered.length}`
                  : `Matching essays: ${filtered.length}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCat("all");
                }}
                className="font-semibold tracking-[0.14em] text-ink uppercase underline underline-offset-4 hover:text-accent"
              >
                {lang === "uk" ? "Скинути" : "Reset"}
              </button>
            </div>
          )}

          {/* Empty state when search finds nothing */}
          {filtered.length === 0 && (
            <div className="border-b border-line py-16 text-center">
              <p className="font-display text-(length:--sb-font-card-title) font-bold text-ink uppercase">
                {lang === "uk"
                  ? "За цим запитом матеріалів не знайдено"
                  : "No essays match your search"}
              </p>
              <p className="mt-2 sb-body text-muted">
                {lang === "uk"
                  ? "Спробуйте інший інгредієнт або перегляньте всі публікації."
                  : "Try another ingredient or browse the full publication index."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCat("all");
                }}
                className="btn-tactile mt-6 inline-flex min-h-[44px] items-center gap-2 bg-ink px-6 py-2.5 sb-label font-bold tracking-[0.16em] text-pearl uppercase hover:bg-aqua hover:text-ink"
              >
                <span>{t("common.all")}</span>
              </button>
            </div>
          )}

          {/* ================================================================
              1. LEAD FEATURE STORY (MAGAZINE COVER SPREAD)
             ================================================================ */}
          {leadArticle && (
            <motion.div
              key={leadArticle.slug}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: LUXURY_EASE }}
              className="border-b border-line py-10 sm:py-12 lg:py-16"
            >
              <Link
                href={`/journal/${leadArticle.slug}`}
                className="group grid gap-7 xl:grid-cols-12 xl:items-center xl:gap-12 2xl:gap-16"
              >
                <div className="overflow-hidden rounded-none bg-paper xl:col-span-7">
                  <img
                    src={leadArticle.cover}
                    srcSet={imageSrcSet(leadArticle.cover)}
                    sizes="(min-width: 1024px) 66vw, 92vw"
                    alt={leadArticle.title[lang]}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-[var(--motion-cinematic)] ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-col xl:col-span-5">
                  <div className="flex items-center gap-3 sb-meta font-semibold tracking-[0.15em] uppercase">
                    <span className="text-accent tabular-nums">01</span>
                    <span className="h-px w-4 bg-line-strong" aria-hidden="true" />
                    <span className="text-accent">{leadArticle.category[lang]}</span>
                  </div>

                  <h2 className="mt-4 sb-section-title-compact font-bold text-ink uppercase transition-colors duration-[var(--motion-medium)] group-hover:text-accent">
                    {leadArticle.title[lang]}
                  </h2>

                  <p className="mt-4 sb-body text-muted">
                    {leadArticle.excerpt[lang]}
                  </p>

                  <p className="mt-5 sb-meta font-medium tracking-[0.14em] text-muted uppercase tabular-nums">
                    {leadArticle.date[lang]} · {leadArticle.readTime[lang]}
                  </p>

                  <span className="mt-7 inline-flex items-center gap-2 self-start sb-label font-semibold tracking-[0.16em] text-ink uppercase transition-colors group-hover:text-accent">
                    <span className="border-b border-ink/35 pb-0.5 transition-colors group-hover:border-accent">
                      {t("common.readMore")}
                    </span>
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-[var(--motion-medium)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            </motion.div>
          )}

          {/* ================================================================
              2. SECONDARY EDITORIAL FEATURE PAIR (02 & 03 — OPEN HAIRLINE SPREAD)
             ================================================================ */}
          {featuredPair.length > 0 && (
            <div className="grid divide-y divide-line border-b border-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              {featuredPair.map((article, idx) => (
                <Link
                  key={article.slug}
                  href={`/journal/${article.slug}`}
                  className="group flex flex-col py-9 transition-colors sm:py-11 lg:px-10 lg:py-12 lg:first:pl-0 lg:last:pr-0"
                >
                  <div className="overflow-hidden rounded-none bg-paper">
                    <img
                      src={article.cover}
                      srcSet={imageSrcSet(article.cover)}
                      sizes="(min-width: 1024px) 50vw, 92vw"
                      alt={article.title[lang]}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[16/10] w-full object-cover transition-transform duration-[var(--motion-cinematic)] ease-out group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 sb-meta font-semibold tracking-[0.14em] uppercase">
                    <span className="inline-flex items-center gap-2.5 text-accent">
                      <span className="tabular-nums">{formatIndex(idx + 1)}</span>
                      <span className="h-px w-3.5 bg-line-strong" aria-hidden="true" />
                      <span>{article.category[lang]}</span>
                    </span>
                    <span className="text-muted tabular-nums">{article.readTime[lang]}</span>
                  </div>

                  <h3 className="mt-3.5 font-display text-(length:--sb-font-card-title) leading-[1.15] font-bold tracking-[-0.015em] text-ink uppercase transition-colors duration-[var(--motion-medium)] group-hover:text-accent sm:text-(length:--sb-font-subsection-title)">
                    {article.title[lang]}
                  </h3>

                  <p className="mt-3 sb-body-secondary text-muted">
                    {article.excerpt[lang]}
                  </p>

                  <div className="mt-auto flex items-center justify-between pt-6 sb-meta font-medium tracking-[0.13em] uppercase">
                    <span className="text-muted tabular-nums">{article.date[lang]}</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink transition-colors group-hover:text-accent">
                      <span>{t("common.readMore")}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-[var(--motion-medium)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* ================================================================
              3. SCALABLE PUBLICATION ARCHIVE INDEX (BUILT FOR 10 TO 50+ ESSAYS)
             ================================================================ */}
          {archiveRows.length > 0 && (
            <div className="mt-4">
              {useEditorialHierarchy && (
                <div className="flex items-center justify-between border-b border-line py-5">
                  <p className="eyebrow text-muted">
                    {lang === "uk" ? "Архів публікацій" : "Publication Archive"}
                  </p>
                  <span className="sb-meta font-medium tracking-[0.14em] text-muted uppercase tabular-nums">
                    {String(displayed.length).padStart(2, "0")} /{" "}
                    {String(filtered.length).padStart(2, "0")}
                  </span>
                </div>
              )}

              <div className="divide-y divide-line border-b border-line">
                {archiveRows.map((article, idx) => (
                  <Link
                    key={article.slug}
                    href={`/journal/${article.slug}`}
                    className="group grid items-center gap-5 py-6 transition-colors hover:bg-paper/45 sm:grid-cols-12 sm:gap-6 sm:px-2 sm:py-7 lg:gap-8"
                  >
                    {/* Index + Category */}
                    <div className="flex items-baseline justify-between gap-3 sm:col-span-3 lg:col-span-2 lg:flex-col lg:items-start lg:gap-1.5">
                      <span aria-hidden="true" className="font-display text-(length:--sb-font-subsection-title) leading-none font-bold tracking-[-0.03em] text-ink/20 tabular-nums transition-colors duration-[var(--motion-medium)] group-hover:text-accent lg:text-(length:--sb-font-section-title-compact)">
                        {formatIndex(archiveStartOffset + idx)}
                      </span>
                      <span className="sb-meta font-semibold tracking-[0.14em] text-accent uppercase">
                        {article.category[lang]}
                      </span>
                    </div>

                    {/* Title + Compact 1-2 line Excerpt + Date */}
                    <div className="sm:col-span-6 lg:col-span-7">
                      <h3 className="sb-card-title font-bold tracking-[-0.01em] text-ink uppercase transition-colors duration-[var(--motion-medium)] group-hover:text-accent">
                        {article.title[lang]}
                      </h3>
                      <p className="mt-2 line-clamp-2 sb-body-secondary text-muted">
                        {article.excerpt[lang]}
                      </p>
                      <p className="mt-3 sb-meta font-medium tracking-[0.14em] text-muted uppercase tabular-nums">
                        {article.date[lang]} · {article.readTime[lang]}
                      </p>
                    </div>

                    {/* Compact Sharp Thumbnail + Arrow */}
                    <div className="flex items-center justify-between gap-4 sm:col-span-3 sm:justify-end lg:col-span-3">
                      <div className="w-32 shrink-0 overflow-hidden rounded-none bg-paper sm:w-36 lg:w-44">
                        <img
                          src={article.cover}
                          srcSet={imageSrcSet(article.cover)}
                          sizes="120px"
                          alt={article.title[lang]}
                          loading="lazy"
                          decoding="async"
                          className="aspect-[16/10] w-full object-cover transition-transform duration-[var(--motion-cinematic)] ease-out group-hover:scale-[1.04]"
                        />
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition-all duration-[var(--motion-medium)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Load More Pagination Control (keeps page clean even with 50+ essays) */}
          {hasMore && (
            <div className="mt-10 flex flex-col items-center justify-between gap-4 sm:flex-row">
              <p className="sb-label tracking-[0.14em] text-muted uppercase tabular-nums">
                {lang === "uk"
                  ? `Показано ${displayed.length} з ${filtered.length} публікацій`
                  : `Showing ${displayed.length} of ${filtered.length} essays`}
              </p>
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + LOAD_MORE_STEP)}
                className="btn-tactile inline-flex min-h-[48px] items-center gap-2.5 border border-ink bg-transparent px-7 py-3 sb-label font-bold tracking-[0.16em] text-ink uppercase hover:border-aqua hover:bg-aqua"
              >
                <span>
                  {lang === "uk" ? "Показати більше публікацій" : "Load More Essays"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ================================================================
          CHAPTER 2: BOTANICAL ALMANAC (HERITAGE, INGREDIENTS & RITUAL NOTES)
         ================================================================ */}
      <section
        data-theme="dark"
        data-header-theme="navy"
        className="bg-ink sb-section-editorial text-pearl"
      >
        <div className="sb-container">
          <div className="mb-10 flex flex-col justify-between gap-4 border-b border-pearl/12 pb-6 sm:mb-12 lg:mb-16 lg:flex-row lg:items-end">
            <div>
              <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Ботанічний альманах · Нотатки ательє"
                    : "Botanical Almanac · Atelier Field Notes"}
                </span>
              </p>
              <h2 className="mt-3 sb-section-title font-bold text-pearl uppercase">
                {lang === "uk"
                  ? "Інгредієнти, традиції та фізіологія шкіри"
                  : "Ingredients, Heritage & Skin Physiology"}
              </h2>
            </div>
            <span className="sb-meta font-medium tracking-[0.16em] text-pearl/70 uppercase tabular-nums">
              {activeNote.num} / 0{ALMANAC_NOTES.length}
            </span>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-16">
            <div className="divide-y divide-pearl/12 border-y border-pearl/12 lg:col-span-5">
              {ALMANAC_NOTES.map((note, idx) => {
                const isActive = activeNoteIdx === idx;
                return (
                  <button
                    key={note.num}
                    type="button"
                    onMouseEnter={() => setActiveNoteIdx(idx)}
                    onFocus={() => setActiveNoteIdx(idx)}
                    onClick={() => setActiveNoteIdx(idx)}
                    className="group relative flex w-full items-baseline justify-between gap-4 py-5 text-left transition-colors duration-[var(--motion-medium)]"
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-y-3 left-0 w-[2px] bg-[var(--sb-aqua-light)] transition-opacity duration-[var(--motion-medium)] ${
                        isActive ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <div
                      className={`transition-all duration-[var(--motion-medium)] ${
                        isActive ? "pl-4" : "pl-0"
                      }`}
                    >
                      <span
                        className={`sb-meta font-semibold tracking-[0.14em] uppercase transition-colors ${
                          isActive
                            ? "text-[var(--sb-aqua-light)]"
                            : "text-[var(--sb-text-muted)] group-hover:text-[var(--sb-aqua-light)]"
                        }`}
                      >
                        {note.num} · {note.topic[lang]}
                      </span>
                      <p
                        className={`mt-1.5 font-display sb-lead font-bold tracking-[0.02em] uppercase transition-colors ${
                          isActive
                            ? "text-pearl"
                            : "text-[var(--sb-text-secondary)] group-hover:text-pearl"
                        }`}
                      >
                        {note.title[lang]}
                      </p>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-all duration-[var(--motion-medium)] ${
                        isActive
                          ? "translate-x-0 text-aqua opacity-100"
                          : "-translate-x-1 text-pearl/40 opacity-0 group-hover:translate-x-0 group-hover:opacity-70"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 lg:pl-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeNote.num}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: LUXURY_EASE }}
                  className="max-w-[60ch]"
                >
                  <p className="eyebrow border-l-2 border-aqua pl-3 text-aqua">
                    {activeNote.num} · {activeNote.topic[lang]}
                  </p>
                  <h3 className="mt-5 font-display text-(length:--sb-font-subsection-title) leading-[1.15] font-bold tracking-[-0.015em] text-pearl uppercase">
                    {activeNote.title[lang]}
                  </h3>
                  <p className="mt-5 text-(length:--sb-font-lead) leading-[1.8] text-pearl/78">
                    {activeNote.body[lang]}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          CHAPTER 3: CLOSING INVITATION (CLEAN PARCHMENT BEFORE DARK FOOTER)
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
                  {lang === "uk" ? "Від теорії до ритуалу" : "From Reading to Ritual"}
                </span>
              </p>
              <h2 className="mt-3 sb-section-title font-bold text-ink uppercase">
                {lang === "uk"
                  ? "Підберіть формули під свій тип і стан шкіри"
                  : "Build a Routine Calibrated to Your Skin"}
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
                href="/atelier"
                className="btn-tactile inline-flex min-h-[52px] items-center justify-center gap-2.5 border border-ink bg-transparent px-7 py-3.5 sb-label font-semibold tracking-[0.16em] text-ink uppercase hover:border-aqua hover:bg-aqua"
              >
                <span>{t("nav.atelier")}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
