"use client";

import { ArrowUpRight, Check, Plus, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import type { Product } from "@/data/products";
import { Price } from "./Price";
import { WishlistButton } from "./WishlistButton";

const CATEGORY_RITUAL_LABEL: Record<
  Product["category"],
  { uk: string; en: string }
> = {
  face: { uk: "Ритуал обличчя", en: "Face Ritual" },
  body: { uk: "Ритуал тіла", en: "Body Ritual" },
  hair: { uk: "Догляд за волоссям", en: "Hair Ritual" },
};

interface ProductCardProps {
  product: Product;
  variant?: "light" | "dark";
  layout?: "classic" | "editorial";
  density?: "default" | "compact";
  showTypeAtRest?: boolean;
  wholeCardLink?: boolean;
  fillHeight?: boolean;
  heightClassName?: string;
  imageOverride?: string;
  seamlessDark?: boolean;
  index?: number;
}

export function ProductCard({
  product,
  variant = "light",
  layout = "classic",
  density = "default",
  showTypeAtRest = false,
  wholeCardLink = false,
  fillHeight = false,
  heightClassName,
  imageOverride,
  seamlessDark = false,
}: ProductCardProps) {
  const { lang, t, addProductToCart } = useStore();
  const dark = variant === "dark";
  const displayImage = imageOverride ?? product.image;
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    addProductToCart(product.id, 1, 0);
    setJustAdded(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 900);
  };

  if (layout === "editorial") {
    const compact = density === "compact";
    const resolvedHeightClass =
      heightClassName ??
      (fillHeight ? "h-[58svh] min-h-[480px] max-h-[600px]" : "aspect-[3/4]");

    return (
      <article
        className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-none border-0 bg-ink ${
          seamlessDark ? "aspect-[3/4] lg:aspect-auto lg:h-full" : resolvedHeightClass
        } ${wholeCardLink ? "cursor-pointer" : ""}`}
      >
        {/* Full-card stretched link (draggable=false keeps desktop mouse-drag carousels & mobile touch-swipe smooth) */}
        {wholeCardLink && (
          <Link
            href={`/product/${product.id}`}
            aria-label={product.name[lang]}
            draggable={false}
            className="absolute inset-0 z-10"
          />
        )}

        {/* Full-bleed photo backdrop: transparent seamless overlay on BOTH mobile and desktop (zero hard horizontal cut) */}
        <div className="absolute -inset-px z-0 block overflow-hidden">
          <img
            src={displayImage}
            alt={product.name[lang]}
            loading="lazy"
            decoding="async"
            draggable={false}
            className={`h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] lg:object-center lg:group-hover:scale-[1.04] ${
              seamlessDark ? "object-top" : ""
            }`}
          />

          {/* Top subtle vignette (hidden at rest on seamlessDark; fades in on hover/focus) */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${
              seamlessDark
                ? "from-ink/55 via-ink/20 to-transparent opacity-0 transition-opacity duration-400 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:opacity-100"
                : "from-ink/45 via-ink/15 to-transparent transition-opacity duration-400 lg:opacity-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:opacity-100"
            }`}
          />

          {/* Resting short bottom scrim (omitted completely on seamlessDark so dark photos melt 100% seamlessly at rest) */}
          {!seamlessDark && (
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 via-ink/48 to-transparent ${
                showTypeAtRest ? "h-[42%]" : "h-[36%]"
              }`}
            />
          )}

          {/* Expanded hover bottom scrim (appears ONLY on hover/focus when seamlessDark is true) */}
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              seamlessDark
                ? "from-ink/95 via-ink/68 to-transparent opacity-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:opacity-100"
                : "from-ink/96 via-ink/72 to-transparent lg:opacity-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:opacity-100"
            }`}
          />
        </div>

        {/* TOP ZONE: High-contrast Dark Navy Editorial Badge (+ stacked 3-line ritual meta on seamlessDark) + Bare Heart */}
        <div
          className={`pointer-events-none relative z-20 flex items-start justify-between gap-2 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:-translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:translate-y-0 lg:group-has-[:focus-visible]:opacity-100 ${
            compact ? "p-4 sm:p-5" : "p-4 sm:p-5 lg:p-6"
          }`}
        >
          <div className="flex flex-col items-start">
            {product.badge ? (
              <span
                className={`border-l-2 border-accent bg-ink/95 leading-none font-bold text-accent uppercase ${
                  compact
                    ? "px-3 py-1.5 text-[11px] tracking-[0.16em] sm:text-[12px]"
                    : "px-3.5 py-1.5 text-[13px] tracking-[0.18em]"
                }`}
              >
                {product.badge === "bestseller"
                  ? lang === "uk"
                    ? "Хіт"
                    : "Hit"
                  : "New"}
              </span>
            ) : !seamlessDark ? (
              <span
                className={`bg-ink/85 leading-none font-semibold text-pearl/90 uppercase ${
                  compact
                    ? "px-3 py-1.5 text-[11px] tracking-[0.14em]"
                    : "px-3.5 py-1.5 text-[12px] tracking-[0.14em]"
                }`}
              >
                {product.variants[0]?.label[lang]}
              </span>
            ) : null}

            {/* Seamless dark carousel: word-by-word vertical editorial stack directly under the badge */}
            {seamlessDark && (
              <div
                className={`${product.badge ? "mt-3" : ""} flex flex-col gap-0.5 pl-0.5 text-xs leading-[1.3] font-semibold tracking-[0.16em] text-pearl uppercase [text-shadow:0_1px_6px_rgba(15,25,34,0.95),0_0_2px_rgba(15,25,34,0.85)] lg:text-[11px] lg:tracking-[0.18em]`}
              >
                {CATEGORY_RITUAL_LABEL[product.category][lang]
                  .split(" ")
                  .map((word, wordIdx) => (
                    <span key={`${word}-${wordIdx}`}>{word}</span>
                  ))}
                {product.variants[0] ? (
                  <span className="mt-0.5 text-accent">
                    {product.variants[0].label[lang]}
                  </span>
                ) : null}
              </div>
            )}
          </div>

          <WishlistButton
            productId={product.id}
            className="btn-tactile pointer-events-auto flex h-11 w-11 items-center justify-center drop-shadow-[0_1px_4px_rgba(14,22,30,0.5)] transition-colors"
            iconClassName="h-5 w-5"
            strokeWidth={1.75}
            activeClassName="text-accent"
            inactiveClassName="text-pearl hover:text-accent"
          />
        </div>

        {/* BOTTOM ZONE: Transparent floating text over the dark reflection zone on BOTH mobile and desktop */}
        <div
          className={`pointer-events-none relative z-20 mt-auto ${
            seamlessDark
              ? "px-4 pt-3 pb-3 [text-shadow:0_1px_8px_rgba(15,25,34,0.92),0_0_2px_rgba(15,25,34,0.8)] sm:px-5 lg:px-6 lg:pt-6 lg:pb-3"
              : compact
                ? "p-4 sm:p-5"
                : "p-4 sm:p-5 lg:p-6"
          }`}
        >
          {/* Category / Step Eyebrow (omitted on seamlessDark since it lives cleanly in the top-left 3-line stack under the badge) */}
          {!seamlessDark && (
            <div className="grid grid-rows-[1fr] transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-rows-[0fr] lg:opacity-0 lg:group-hover:grid-rows-[1fr] lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:grid-rows-[1fr] lg:group-has-[:focus-visible]:opacity-100">
              <div className="overflow-hidden">
                <p className="mb-1.5 truncate text-xs font-semibold tracking-[0.14em] text-accent uppercase">
                  {CATEGORY_RITUAL_LABEL[product.category][lang]}
                  {!showTypeAtRest && product.variants[0]
                    ? ` · ${product.variants[0].label[lang]}`
                    : ""}
                </p>
              </div>
            </div>
          )}

          {/* Product Name (plain heading when wholeCardLink covers the card to avoid duplicate <Link> & drag conflicts) */}
          {wholeCardLink ? (
            <h3
              className={`block font-display leading-[1.08] text-pearl transition-colors ${
                seamlessDark
                  ? "line-clamp-1 font-medium tracking-[0.01em] lg:line-clamp-2"
                  : "line-clamp-2 font-semibold"
              } ${
                compact
                  ? "text-2xl sm:text-[22px] lg:text-[24px] xl:text-[26px]"
                  : fillHeight
                    ? "text-2xl sm:text-2xl lg:text-[32px]"
                    : "text-[1.45rem] sm:text-[1.65rem] lg:text-[32px]"
              }`}
            >
              {product.line ? product.line[lang] : product.name[lang]}
            </h3>
          ) : (
            <Link
              href={`/product/${product.id}`}
              draggable={false}
              className={`pointer-events-auto block font-display leading-[1.08] text-pearl transition-colors ${
                seamlessDark
                  ? "line-clamp-1 font-medium tracking-[0.01em] lg:line-clamp-2"
                  : "line-clamp-2 font-semibold"
              } ${
                compact
                  ? "text-2xl sm:text-[22px] lg:text-[24px] xl:text-[26px]"
                  : fillHeight
                    ? "text-2xl sm:text-2xl lg:text-[32px]"
                    : "text-[1.45rem] sm:text-[1.65rem] lg:text-[32px]"
              }`}
            >
              {product.line ? product.line[lang] : product.name[lang]}
            </Link>
          )}

          {/* Product Type & Volume (always visible at rest in catalog for instant comparison) */}
          {showTypeAtRest && (
            <p className="mt-1 truncate text-[0.8125rem] font-medium tracking-[0.01em] text-pearl/85 sm:text-sm">
              {product.productType[lang]}
              {product.variants[0] ? ` · ${product.variants[0].label[lang]}` : ""}
            </p>
          )}

          {/* Short Tagline (on seamlessDark hidden on mobile so transparent title+price sit cleanly over reflection without covering the bottle; expands on desktop hover) */}
          <div
            className={`${
              seamlessDark ? "hidden lg:grid" : "grid"
            } grid-rows-[1fr] transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-rows-[0fr] lg:opacity-0 lg:delay-75 lg:group-hover:grid-rows-[1fr] lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:grid-rows-[1fr] lg:group-has-[:focus-visible]:opacity-100`}
          >
            <div className="overflow-hidden">
              <p
                className={`mt-1 mb-1 line-clamp-2 text-sm leading-snug text-pearl/85 lg:mt-1.5 lg:min-h-0 lg:leading-relaxed ${
                  compact ? "lg:mb-6" : "lg:mb-7"
                }`}
              >
                {product.shortTagline[lang]}
              </p>
            </div>
          </div>

          {/* Price (aqua at rest, transitions to white on desktop hover) + Shopping Bag */}
          <div className="mt-1 flex items-center justify-between gap-3 lg:mt-1.5">
            <span
              className={`leading-none font-semibold tracking-wide text-accent transition-colors duration-300 lg:group-hover:text-pearl ${
                compact ? "text-lg lg:text-[19px]" : "text-xl lg:text-xl"
              }`}
            >
              <Price value={product.price} lang={lang} />
            </span>

            <div className="pointer-events-auto flex items-center gap-2 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:-my-3 lg:translate-y-2 lg:opacity-0 lg:delay-75 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:translate-y-0 lg:group-has-[:focus-visible]:opacity-100">
              <button
                type="button"
                onClick={handleQuickAdd}
                aria-label={t("common.addToCart")}
                className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center drop-shadow-[0_1px_4px_rgba(14,22,30,0.55)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-75 lg:h-11 lg:w-11 ${
                  justAdded
                    ? "scale-115 text-accent"
                    : "text-accent hover:scale-105 hover:text-pearl"
                }`}
              >
                {justAdded ? (
                  <Check className="h-6 w-6" strokeWidth={2.2} />
                ) : (
                  <ShoppingBag className="h-6 w-6" strokeWidth={1.75} />
                )}
              </button>

              {!wholeCardLink && (
                <Link
                  href={`/product/${product.id}`}
                  aria-label={t("common.details")}
                  className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-surface text-ink transition-colors hover:bg-accent"
                >
                  <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.9} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col">
      {/* Crisp 3:4 Studio Frame */}
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-2xl border transition-all duration-300 ${
          dark
            ? "border-pearl/12 bg-espresso shadow-[0_8px_28px_rgba(0,0,0,0.28)] group-hover:border-accent/55"
            : "border-line bg-surface shadow-[0_2px_12px_rgba(23,26,28,0.03)] group-hover:border-accent/60 group-hover:shadow-[0_14px_34px_rgba(23,26,28,0.08)]"
        }`}
      >
        <Link
          href={`/product/${product.id}`}
          className="block h-full w-full overflow-hidden"
        >
          <img
            src={displayImage}
            alt={product.name[lang]}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
          />
        </Link>

        {/* Top Badges & Wishlist */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-1.5 sm:inset-x-3 sm:top-3">
          {product.badge ? (
            <span
              className={`rounded-full px-2.5 py-1 text-[9px] font-bold tracking-[0.14em] uppercase backdrop-blur-md sm:px-3 sm:text-[10px] ${
                product.badge === "bestseller"
                  ? "bg-ink/90 text-accent"
                  : "bg-accent text-ink"
              }`}
            >
              {product.badge === "bestseller"
                ? lang === "uk"
                  ? "Хіт"
                  : "Hit"
                : lang === "uk"
                  ? "New"
                  : "New"}
            </span>
          ) : (
            <span />
          )}

          <WishlistButton
            productId={product.id}
            className="btn-tactile pointer-events-auto flex h-9 w-9 items-center justify-center rounded-none border backdrop-blur-md sm:h-10 sm:w-10"
            iconClassName="h-4 w-4"
            strokeWidth={1.8}
            activeClassName="border-accent bg-ink text-accent"
            inactiveClassName="border-ink/10 bg-surface/85 text-ink hover:bg-ink hover:text-surface"
          />
        </div>

        {/* Mobile Floating + Quick-Add Circle (compact, 2-col friendly!) */}
        <button
          type="button"
          onClick={() => addProductToCart(product.id, 1, 0)}
          aria-label={t("common.addToCart")}
          className="btn-tactile absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-ink text-surface shadow-lg hover:bg-accent hover:text-ink lg:hidden"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} />
        </button>

        {/* Desktop Floating Quick-Add Bar on Hover */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 hidden translate-y-3 opacity-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100 lg:block">
          <button
            type="button"
            onClick={() => addProductToCart(product.id, 1, 0)}
            className="btn-tactile pointer-events-auto flex w-full items-center justify-center gap-2 rounded-full bg-ink/95 px-4 py-3 text-[11px] font-bold tracking-[0.16em] text-surface uppercase shadow-xl backdrop-blur-md hover:bg-accent hover:text-ink"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span>{t("common.addToCart")}</span>
          </button>
        </div>
      </div>

      {/* Product Typography (100% Crisp Futura PT) */}
      <div className="flex flex-1 flex-col pt-3 sm:pt-4">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold tracking-[0.1em] uppercase">
          <span className={`truncate ${dark ? "text-accent" : "text-accent"}`}>
            {CATEGORY_RITUAL_LABEL[product.category][lang]}
          </span>
          <span className={`shrink-0 ${dark ? "text-pearl/55" : "text-muted"}`}>
            {product.variants[0]?.label[lang]}
          </span>
        </div>

        <Link
          href={`/product/${product.id}`}
          className={`mt-1 text-base leading-snug font-bold tracking-[-0.01em] transition-colors sm:text-lg ${
            dark
              ? "text-pearl hover:text-accent"
              : "text-ink hover:text-accent"
          }`}
        >
          {product.line ? product.line[lang] : product.name[lang]}
        </Link>

        <p
          className={`mt-1 line-clamp-2 text-xs leading-relaxed ${
            dark ? "text-pearl/65" : "text-muted"
          }`}
        >
          {product.shortTagline[lang]}
        </p>

        <div className="mt-auto flex items-center justify-between pt-2.5 sm:pt-3.5">
          <span
            className={`text-sm font-bold tracking-wide sm:text-base ${
              dark ? "text-pearl" : "text-ink"
            }`}
          >
            <Price value={product.price} lang={lang} />
          </span>
          <span
            className={`hidden text-xs font-semibold opacity-0 transition-opacity group-hover:opacity-100 lg:inline ${
              dark ? "text-accent" : "text-accent"
            }`}
          >
            {t("common.details")} →
          </span>
        </div>
      </div>
    </article>
  );
}
