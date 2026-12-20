"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Heart,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import { Price } from "@/components/Price";
import {
  Badge,
  type BadgeVariant,
  Button,
  ButtonLink,
  type ButtonSize,
  type ButtonVariant,
  IconButton,
  type IconButtonSize,
  type IconButtonVariant,
} from "@/components/ui";
import { useStore } from "@/context/StoreContext";

const BUTTON_VARIANTS: ButtonVariant[] = [
  "primary",
  "secondary",
  "accent",
  "inverse",
  "ghost",
  "link",
  "danger",
];

const BUTTON_SIZES: Array<{ size: ButtonSize; spec: string }> = [
  { size: "sm", spec: "44px" },
  { size: "md", spec: "48px" },
  { size: "lg", spec: "52 / 54px" },
  { size: "xl", spec: "56 / 60px" },
];

const ICON_SIZES: Array<{ size: IconButtonSize; spec: string }> = [
  { size: "sm", spec: "40×40 · 16px" },
  { size: "md", spec: "44×44 · 20px" },
  { size: "lg", spec: "48×48 · 24px" },
  { size: "featured", spec: "52×52 · 26px" },
];

const ICON_VARIANTS: IconButtonVariant[] = [
  "ghost",
  "subtle",
  "outline",
  "solid",
  "accent",
  "inverse",
];

const BADGE_VARIANTS: BadgeVariant[] = [
  "hit",
  "new",
  "accent",
  "comingSoon",
  "preorder",
  "unavailable",
  "dark",
  "subtle",
  "outline",
  "success",
  "danger",
];

export function UiKitClient() {
  const { lang, setLang } = useStore();
  const [demoLoading, setDemoLoading] = useState(false);
  const [clickCount, setClickCount] = useState(0);

  const triggerSimulatedAction = () => {
    if (demoLoading) return;
    setDemoLoading(true);
    setClickCount((c) => c + 1);
    window.setTimeout(() => {
      setDemoLoading(false);
    }, 1500);
  };

  return (
    <div data-header-theme="parchment" className="min-h-screen bg-parchment sb-page-top pb-28">
      <div className="sb-container">
        {/* Masthead */}
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-accent">
              Development Only · Stage 1 UI Primitives
            </p>
            <h1 className="mt-[var(--sb-heading-gap)] sb-page-title font-bold text-ink uppercase">
              Sophie Bilynska UI Kit
            </h1>
            <p className="mt-[var(--sb-description-gap)] max-w-2xl sb-body text-ink-soft">
              {lang === "uk"
                ? "Єдина візуальна система кнопок, іконок-кнопок, посилань та бейджів. Перевірте всі варіанти, розміри, стани та контраст на світлому й темному фоні."
                : "Unified visual system for buttons, button links, icon buttons, and badges. Inspect all variants, sizes, states, and contrast across light and dark surfaces."}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-end">
            <Button
              variant={lang === "uk" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setLang("uk")}
            >
              UA
            </Button>
            <Button
              variant={lang === "en" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setLang("en")}
            >
              EN
            </Button>
          </div>
        </div>

        {/* 1. BUTTON VARIANTS — LIGHT SURFACE */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">01 · Buttons — Light Surface (#FDFCFB)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Усі 7 варіантів кнопок" : "All 7 Button Variants"}
          </h2>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button variant="primary" size="md" iconRight={ArrowRight}>
              {lang === "uk" ? "Переглянути крем" : "Explore Cream"}
            </Button>
            <Button variant="secondary" size="md" iconLeft={BoutiqueBagIcon}>
              {lang === "uk" ? "У кошик · " : "Add · "}
              <Price value={950} lang={lang} />
            </Button>
            <Button variant="accent" size="md" iconLeft={BoutiqueBagIcon}>
              {lang === "uk" ? "Додати у кошик" : "Add to Bag"}
            </Button>
            <Button variant="ghost" size="md">
              {lang === "uk" ? "Скасувати" : "Cancel"}
            </Button>
            <Button variant="link" iconRight={ArrowUpRight}>
              {lang === "uk" ? "Усі набори" : "Explore All Sets"}
            </Button>
            <Button variant="danger" size="md" iconLeft={Trash2}>
              {lang === "uk" ? "Видалити" : "Delete"}
            </Button>
          </div>

          {/* Dark Surface Preview */}
          <div data-theme="dark" className="mt-8 bg-ink p-6 text-pearl sm:p-8">
            <p className="eyebrow text-aqua">Dark Obsidian Surface (#0F1922)</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Button variant="inverse" size="lg" iconLeft={BoutiqueBagIcon}>
                {lang === "uk" ? "Додати у кошик · " : "Add to Bag · "}
                <Price value={1200} lang={lang} />
              </Button>
              <Button variant="accent" size="lg" iconRight={ArrowRight}>
                {lang === "uk" ? "Оформити замовлення" : "Proceed to Checkout"}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="border-pearl/35 text-pearl hover:border-pearl hover:bg-pearl hover:text-ink"
              >
                {lang === "uk" ? "Детальніше" : "Learn More"}
              </Button>
              <Button
                variant="link"
                iconRight={ArrowRight}
                className="text-pearl/85 hover:text-aqua"
              >
                {lang === "uk" ? "Детальніше про формулу" : "Explore formula"}
              </Button>
            </div>
          </div>
        </section>

        {/* 2. BUTTON SIZES & STATES */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">02 · Sizes & Interactive States</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Розміри sm / md / lg / xl та стани" : "Sizes sm / md / lg / xl & States"}
          </h2>

          <div className="mt-6 flex flex-wrap items-end gap-4">
            {BUTTON_SIZES.map(({ size, spec }) => (
              <div key={size} className="flex flex-col items-start gap-2">
                <span className="sb-meta font-semibold text-muted uppercase">
                  {size} ({spec})
                </span>
                <Button variant="primary" size={size} iconRight={ArrowRight}>
                  {lang === "uk" ? "Колекція" : "Collection"}
                </Button>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="border border-line bg-surface p-5">
              <p className="sb-label font-semibold text-muted uppercase">
                {lang === "uk" ? "Стан Disabled" : "Disabled State"}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {BUTTON_VARIANTS.slice(0, 4).map((v) => (
                  <Button key={v} variant={v === "inverse" ? "danger" : v} size="sm" disabled>
                    {v === "inverse" ? "danger" : v}
                  </Button>
                ))}
              </div>
            </div>

            <div className="border border-line bg-surface p-5">
              <p className="sb-label font-semibold text-muted uppercase">
                {lang === "uk" ? "Стан Loading (блокує повторний клік)" : "Loading State (Blocks Re-click)"}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button variant="primary" size="md" loading>
                  {lang === "uk" ? "Збереження…" : "Saving…"}
                </Button>
                <Button variant="accent" size="md" loading>
                  {lang === "uk" ? "Додаємо…" : "Adding…"}
                </Button>
              </div>
            </div>

            <div className="border border-line bg-surface p-5">
              <p className="sb-label font-semibold text-muted uppercase">
                {lang === "uk" ? "Живий тест Loading" : "Live Loading Test"}
              </p>
              <div className="mt-4 flex flex-col items-start gap-2">
                <Button
                  variant="accent"
                  size="md"
                  iconLeft={BoutiqueBagIcon}
                  loading={demoLoading}
                  onClick={triggerSimulatedAction}
                >
                  {demoLoading
                    ? lang === "uk"
                      ? "Обробка…"
                      : "Processing…"
                    : lang === "uk"
                      ? "Натисни для тесту"
                      : "Click to Test"}
                </Button>
                <span className="sb-meta text-muted tabular-nums">
                  {lang === "uk" ? "Успішних кліків:" : "Accepted clicks:"} {clickCount}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. BUTTON LINK */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">03 · ButtonLink (Next.js Link & External Anchor)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Семантичні кнопки-посилання" : "Semantic Button Links"}
          </h2>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <ButtonLink href="/catalog" variant="primary" size="lg" iconRight={ArrowRight}>
              {lang === "uk" ? "Перейти до каталогу" : "Go to Catalog"}
            </ButtonLink>
            <ButtonLink href="/quiz" variant="secondary" size="lg" iconLeft={Sparkles}>
              {lang === "uk" ? "Пройти підбір за 30 с" : "30-Sec Ritual Finder"}
            </ButtonLink>
            <ButtonLink
              href="https://t.me/+380631790642"
              external
              variant="accent"
              size="md"
              iconLeft={Send}
            >
              {lang === "uk" ? "Написати в Telegram" : "Message on Telegram"}
            </ButtonLink>
            <ButtonLink href="/atelier" variant="link" iconRight={ArrowUpRight}>
              {lang === "uk" ? "Про ательє" : "About Atelier"}
            </ButtonLink>
          </div>
        </section>

        {/* 4. ICON BUTTONS */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">04 · IconButton (40 / 44 / 48 / 52 px Touch Targets)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Кнопки-іконки та області натискання" : "Icon Buttons & Touch Targets"}
          </h2>

          <div className="mt-6 flex flex-wrap items-end gap-5">
            {ICON_SIZES.map(({ size, spec }) => (
              <div key={size} className="flex flex-col items-center gap-2">
                <span className="sb-meta text-muted">{spec}</span>
                <IconButton
                  variant="outline"
                  size={size}
                  icon={BoutiqueBagIcon}
                  aria-label={`IconButton ${size}`}
                />
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {ICON_VARIANTS.filter((v) => v !== "inverse").map((v) => (
              <IconButton
                key={v}
                variant={v}
                size="md"
                icon={v === "accent" ? Plus : v === "solid" ? Heart : X}
                aria-label={`IconButton ${v}`}
              />
            ))}
            <IconButton variant="outline" size="md" icon={ArrowLeft} loading aria-label="Loading icon button" />
            <IconButton variant="outline" size="md" icon={ArrowRight} disabled aria-label="Disabled icon button" />
          </div>

          <div data-theme="dark" className="mt-6 inline-flex items-center gap-3 bg-ink p-4 text-pearl">
            <IconButton variant="inverse" size="md" icon={ArrowLeft} aria-label="Prev dark" />
            <IconButton variant="inverse" size="md" icon={ArrowRight} aria-label="Next dark" />
            <IconButton variant="accent" size="md" icon={BoutiqueBagIcon} aria-label="Quick add dark" />
          </div>
        </section>

        {/* 5. BADGES */}
        <section className="sb-section-standard">
          <p className="eyebrow text-accent">05 · Badge (sm & md)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Бейджі товарів та статусів" : "Product & Status Badges"}
          </h2>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {BADGE_VARIANTS.map((v) => (
              <Badge key={v} variant={v} size="md">
                {v === "hit"
                  ? lang === "uk"
                    ? "Хіт"
                    : "Hit"
                  : v === "new"
                    ? "New"
                    : v}
              </Badge>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {BADGE_VARIANTS.map((v) => (
              <Badge key={`sm-${v}`} variant={v} size="sm">
                {v === "hit"
                  ? lang === "uk"
                    ? "Хіт"
                    : "Hit"
                  : v === "new"
                    ? "New"
                    : v}
              </Badge>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
