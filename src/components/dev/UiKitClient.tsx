"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Heart,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { TextInput, TextArea } from "@/components/ui/TextControl";
import { FormField } from "@/components/forms/FormField";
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
  PhoneCountryInput,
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

const TYPOGRAPHY_SCALE: Array<{ cls: string; token: string; sampleUk: string; sampleEn: string }> = [
  { cls: "sb-page-title font-bold uppercase", token: "--sb-font-page-title", sampleUk: "Заголовок сторінки", sampleEn: "Page Title" },
  { cls: "sb-section-title-large font-bold uppercase", token: "--sb-font-section-title-large", sampleUk: "Великий заголовок секції", sampleEn: "Large Section Title" },
  { cls: "sb-section-title font-bold uppercase", token: "--sb-font-section-title", sampleUk: "Заголовок секції", sampleEn: "Section Title" },
  { cls: "sb-section-title-compact font-bold uppercase", token: "--sb-font-section-title-compact", sampleUk: "Компактний заголовок", sampleEn: "Compact Section Title" },
  { cls: "sb-subsection-title font-bold uppercase", token: "--sb-font-subsection-title", sampleUk: "Підзаголовок секції", sampleEn: "Subsection Title" },
  { cls: "sb-card-title font-bold", token: "--sb-font-card-title", sampleUk: "Назва продукту в картці", sampleEn: "Product Card Title" },
  { cls: "sb-product-price font-bold tabular-nums", token: "--sb-font-product-price", sampleUk: "1 200 ₴", sampleEn: "1 200 ₴" },
  { cls: "sb-lead", token: "--sb-font-lead", sampleUk: "Вступний лід-абзац для описів формул та сторінок ательє.", sampleEn: "Lead paragraph for formula introductions and atelier pages." },
  { cls: "sb-body", token: "--sb-font-body", sampleUk: "Основний текст опису, інструкцій та інформаційних блоків.", sampleEn: "Primary body copy for descriptions, rituals, and content blocks." },
  { cls: "sb-body-secondary text-ink-soft", token: "--sb-font-secondary", sampleUk: "Допоміжний текст другого рівня для приміток та карток.", sampleEn: "Secondary copy for supporting notes and card details." },
  { cls: "sb-eyebrow text-accent", token: "--sb-font-eyebrow", sampleUk: "Надзаголовок секції", sampleEn: "Section Eyebrow" },
  { cls: "sb-label font-semibold uppercase tracking-[0.1em]", token: "--sb-font-label", sampleUk: "Мітка поля або фільтра", sampleEn: "Field or Filter Label" },
  { cls: "sb-button-text font-bold uppercase tracking-[0.13em]", token: "--sb-font-button", sampleUk: "Текст кнопки CTA", sampleEn: "CTA Button Label" },
  { cls: "sb-meta text-muted", token: "--sb-font-meta", sampleUk: "Метадані · 50 мл · Наявність", sampleEn: "Metadata · 50 ml · In Stock" },
  { cls: "sb-micro font-bold uppercase tracking-[0.14em] text-muted", token: "--sb-font-micro", sampleUk: "Мікро-бейдж", sampleEn: "Micro Badge" },
];

const COLOR_SWATCHES: Array<{ name: string; token: string; bgClass: string; border?: boolean }> = [
  { name: "Paper", token: "--sb-paper", bgClass: "bg-paper", border: true },
  { name: "Parchment", token: "--sb-parchment", bgClass: "bg-parchment", border: true },
  { name: "Ivory", token: "--sb-ivory", bgClass: "bg-ivory", border: true },
  { name: "Surface", token: "--sb-surface", bgClass: "bg-surface", border: true },
  { name: "Pearl", token: "--sb-white", bgClass: "bg-pearl", border: true },
  { name: "Ink", token: "--sb-obsidian", bgClass: "bg-ink" },
  { name: "Ink Soft", token: "--sb-ink-soft", bgClass: "bg-ink-soft" },
  { name: "Muted", token: "--sb-muted", bgClass: "bg-muted" },
  { name: "Accent", token: "--sb-accent", bgClass: "bg-accent" },
  { name: "Aqua", token: "--sb-aqua-light", bgClass: "bg-aqua" },
  { name: "Aqua Dark", token: "--sb-aqua-dark", bgClass: "bg-aqua-dark" },
  { name: "Sage", token: "--sb-sage", bgClass: "bg-sage" },
  { name: "Danger", token: "--sb-danger", bgClass: "bg-danger" },
];

const RADIUS_TOKENS: Array<{ name: string; token: string; cls: string }> = [
  { name: "Button", token: "--sb-radius-button (4px)", cls: "rounded-(--sb-radius-button)" },
  { name: "Input", token: "--sb-radius-input (0px)", cls: "rounded-(--sb-radius-input)" },
  { name: "Card", token: "--sb-radius-card (0px)", cls: "rounded-(--sb-radius-card)" },
  { name: "Badge", token: "--sb-radius-badge (0px)", cls: "rounded-(--sb-radius-badge)" },
  { name: "Pill", token: "--sb-radius-pill (9999px)", cls: "rounded-(--sb-radius-pill)" },
];

const SHADOW_TOKENS: Array<{ name: string; token: string; cls: string }> = [
  { name: "Card", token: "--sb-shadow-card", cls: "shadow-(--sb-shadow-card)" },
  { name: "Card Hover", token: "--sb-shadow-card-hover", cls: "shadow-(--sb-shadow-card-hover)" },
  { name: "Sticky Bar", token: "--sb-shadow-bar", cls: "shadow-(--sb-shadow-bar)" },
  { name: "Slide Sheet", token: "--sb-shadow-sheet", cls: "shadow-(--sb-shadow-sheet)" },
  { name: "Popover", token: "--sb-shadow-popover", cls: "shadow-(--sb-shadow-popover)" },
];

const Z_INDEX_TOKENS: Array<{ name: string; token: string; val: string }> = [
  { name: "Header", token: "--sb-z-header", val: "50" },
  { name: "Sticky Bar", token: "--sb-z-bar", val: "60" },
  { name: "Drawer", token: "--sb-z-drawer", val: "70" },
  { name: "Modal", token: "--sb-z-modal", val: "80" },
  { name: "Popover", token: "--sb-z-popover", val: "90" },
  { name: "Toast", token: "--sb-z-toast", val: "100" },
];

const MOTION_TOKENS: Array<{ name: string; token: string; ms: string }> = [
  { name: "Instant", token: "--motion-instant", ms: "100ms" },
  { name: "Fast", token: "--motion-fast", ms: "160ms" },
  { name: "Normal", token: "--motion-normal", ms: "240ms" },
  { name: "Medium", token: "--motion-medium", ms: "320ms" },
  { name: "Slow", token: "--motion-slow", ms: "450ms" },
  { name: "Showcase", token: "--motion-showcase", ms: "520ms" },
  { name: "Cinematic", token: "--motion-cinematic", ms: "800ms" },
];

export function UiKitClient() {
  const { lang, setLang } = useStore();
  const [demoLoading, setDemoLoading] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const [motionMoved, setMotionMoved] = useState(false);
  const [demoPhoneBoxed, setDemoPhoneBoxed] = useState("+380631790642");
  const [demoPhoneUnderline, setDemoPhoneUnderline] = useState("+380");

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
          <p className="eyebrow text-accent">01 · Buttons — Light Surface (bg-parchment)</p>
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
            <p className="eyebrow text-aqua">Dark Obsidian Surface (data-theme=&quot;dark&quot;)</p>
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
        <section className="sb-section-standard border-b border-line">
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

        {/* 6. TYPOGRAPHY SCALE */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">06 · Typography Scale (Futura PT · sb-*)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Семантична шкала типографики" : "Semantic Typography Scale"}
          </h2>

          <div className="mt-6 divide-y divide-line border-y border-line">
            {TYPOGRAPHY_SCALE.map((row) => (
              <div
                key={row.token}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <p className={`${row.cls} min-w-0 text-ink`}>
                  {lang === "uk" ? row.sampleUk : row.sampleEn}
                </p>
                <span className="shrink-0 sb-meta text-muted tabular-nums">
                  {row.token}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 7. COLOR TOKENS */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">07 · Color Tokens (colors.css)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Палітра поверхонь та акцентів" : "Surface & Accent Palette"}
          </h2>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {COLOR_SWATCHES.map((swatch) => (
              <div key={swatch.token} className="flex flex-col gap-2">
                <div
                  className={`h-16 w-full ${swatch.bgClass} ${
                    swatch.border ? "border border-line" : ""
                  }`}
                />
                <div>
                  <p className="sb-label font-semibold text-ink">{swatch.name}</p>
                  <p className="sb-meta text-muted">{swatch.token}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 8. RADII & SECTION RHYTHM */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">08 · Corner Radii & Rhythm (spacing.css)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Токени скруглень та вертикальний ритм" : "Corner Radius Tokens & Vertical Rhythm"}
          </h2>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {RADIUS_TOKENS.map((r) => (
              <div key={r.name} className="flex flex-col items-start gap-2">
                <div
                  className={`flex h-16 w-full items-center justify-center border border-ink bg-surface sb-label font-semibold text-ink ${r.cls}`}
                >
                  {r.name}
                </div>
                <span className="sb-meta text-muted">{r.token}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 9. FORM CONTROLS */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">09 · Form Controls (FormField & PhoneCountryInput)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Поля вводу та стани валідації" : "Form Fields & Validation States"}
          </h2>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <FormField
              id="uikit-name"
              label={lang === "uk" ? "Ім'я та прізвище" : "Full Name"}
              hint={lang === "uk" ? "Як у документі для Нової Пошти" : "As shown on delivery ID"}
              required
            >
              {(a11y) => (
                <TextInput
                  {...a11y}
                  type="text"
                  defaultValue="Софія Білинська"
                />
              )}
            </FormField>

            <FormField
              id="uikit-email-error"
              label="Email"
              error={lang === "uk" ? "Перевірте формат електронної пошти" : "Please enter a valid email"}
              required
            >
              {(a11y) => (
                <TextInput
                  {...a11y}
                  type="email"
                  defaultValue="invalid-email"
                />
              )}
            </FormField>

            <FormField id="uikit-underline" label={lang === "uk" ? "Прізвище" : "Last name"}>
              {(a11y) => <TextInput {...a11y} appearance="underline" placeholder={lang === "uk" ? "Білинська" : "Bilynska"} />}
            </FormField>
            <FormField id="uikit-comment" label={lang === "uk" ? "Запитання" : "Question"}>
              {(a11y) => <TextArea {...a11y} rows={2} />}
            </FormField>

            <FormField
              id="uikit-phone-boxed"
              label={lang === "uk" ? "Телефон (boxed)" : "Phone (boxed)"}
            >
              {(a11y) => (
                <PhoneCountryInput
                  id={a11y.id}
                  lang={lang}
                  variant="box"
                  value={demoPhoneBoxed}
                  onChange={setDemoPhoneBoxed}
                />
              )}
            </FormField>

            <FormField
              id="uikit-phone-underline"
              label={lang === "uk" ? "Телефон (underline · error)" : "Phone (underline · error)"}
              error={lang === "uk" ? "Введіть повний номер" : "Enter full phone number"}
            >
              {(a11y) => (
                <PhoneCountryInput
                  id={a11y.id}
                  lang={lang}
                  variant="underline"
                  value={demoPhoneUnderline}
                  onChange={setDemoPhoneUnderline}
                  error="invalid"
                />
              )}
            </FormField>
          </div>
        </section>

        {/* 10. ELEVATION SHADOWS */}
        <section className="sb-section-standard border-b border-line">
          <p className="eyebrow text-accent">10 · Elevation Shadows (colors.css)</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Рівні тіней та глибини" : "Elevation Shadow Levels"}
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {SHADOW_TOKENS.map((sh) => (
              <div key={sh.token} className={`border border-line bg-surface p-5 ${sh.cls}`}>
                <p className="sb-label font-semibold text-ink">{sh.name}</p>
                <p className="mt-1 sb-meta text-muted">{sh.token}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 11. Z-INDEX & MOTION TOKENS */}
        <section className="sb-section-standard">
          <p className="eyebrow text-accent">11 · Z-Index Layers & Motion Tokens</p>
          <h2 className="mt-[var(--sb-heading-gap)] sb-subsection-title font-bold text-ink uppercase">
            {lang === "uk" ? "Шари Z-Index та шкала анімацій" : "Z-Index Scale & Motion Tokens"}
          </h2>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Z_INDEX_TOKENS.map((z) => (
              <div key={z.token} className="border border-line bg-surface p-4">
                <p className="sb-card-title font-bold text-accent tabular-nums">z-{z.val}</p>
                <p className="mt-1 sb-label font-semibold text-ink">{z.name}</p>
                <p className="sb-meta text-muted">{z.token}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 border border-line bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="sb-label font-bold uppercase text-ink">
                {lang === "uk" ? "Інтерактивний тест тривалостей (--ease-out)" : "Interactive Duration Test (--ease-out)"}
              </p>
              <Button variant="secondary" size="sm" iconLeft={Play} onClick={() => setMotionMoved((v) => !v)}>
                {lang === "uk" ? "Запустити анімацію" : "Toggle Motion"}
              </Button>
            </div>
            <div className="mt-5 space-y-3">
              {MOTION_TOKENS.map((m) => (
                <div key={m.token} className="grid grid-cols-[150px_1fr] items-center gap-4">
                  <span className="sb-meta text-muted tabular-nums">
                    {m.name} ({m.ms})
                  </span>
                  <div className="h-3 overflow-hidden bg-paper">
                    <div
                      style={{
                        transitionDuration: `var(${m.token})`,
                        transitionTimingFunction: "var(--ease-out)",
                        width: motionMoved ? "100%" : "18%",
                      }}
                      className="h-full bg-ink transition-[width]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
