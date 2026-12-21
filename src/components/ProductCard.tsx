"use client";

import { ArrowUpRight, Check, Plus } from "lucide-react";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import { IconButton } from "@/components/ui";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import type { Product } from "@/data/products";
import { Price } from "./Price";
import { WishlistButton } from "./WishlistButton";
import { imageSrcSet } from "@/lib/responsive-image";

const CATEGORY_RITUAL_LABEL: Record<
  Product["category"],
  { uk: string; en: string }
> = {
  face: { uk: "Ритуал обличчя", en: "Face Ritual" },
  body: { uk: "Ритуал тіла", en: "Body Ritual" },
  hair: { uk: "Ритуал волосся", en: "Hair Ritual" },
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
  titleOverride?: string;
  hoverSubtitle?: string;
  hoverDescription?: string;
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
  titleOverride,
  hoverSubtitle,
  hoverDescription,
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
            srcSet={imageSrcSet(displayImage)}
            sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, 92vw"
            alt={product.name[lang]}
            loading="lazy"
            decoding="async"
            draggable={false}
            className={`sb-motion-img h-full w-full will-change-transform ${
              seamlessDark
                ? "object-contain object-top transition-transform duration-[var(--motion-showcase)] ease-[var(--ease-out)] lg:object-center lg:group-hover:translate-y-[4%] lg:group-hover:scale-[1.24] lg:group-has-[:focus-visible]:translate-y-[4%] lg:group-has-[:focus-visible]:scale-[1.24]"
                : "object-cover transition-transform duration-[var(--motion-showcase)] ease-[var(--ease-out)] lg:object-center lg:group-hover:scale-[1.04]"
            }`}
          />

          {/* Top subtle vignette (omitted on seamlessDark so white caps never turn greyish) */}
          {!seamlessDark && (
            <div className="sb-overlay-image-top pointer-events-none absolute inset-x-0 top-0 h-24 transition-opacity duration-[var(--motion-slow)] lg:opacity-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:opacity-100" />
          )}

          {/* Resting short bottom scrim (omitted completely on seamlessDark so dark photos melt 100% seamlessly at rest) */}
          {!seamlessDark && (
            <div
              className={`sb-overlay-product-default pointer-events-none absolute inset-x-0 bottom-0 ${
                showTypeAtRest ? "h-[52%]" : "h-[44%]"
              }`}
            />
          )}

          {/* Expanded hover bottom scrim (multi-stop #0F1922 curve on seamlessDark for crisp readability over white glass & dark labels) */}
          {seamlessDark ? (
            <div className="sb-overlay-product-seamless pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-[var(--motion-slow)] ease-[var(--ease-out)] lg:delay-[100ms] lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:opacity-100" />
          ) : (
            <div className="sb-overlay-product-hover pointer-events-none absolute inset-x-0 bottom-0 h-[66%] transition-opacity duration-[var(--motion-slow)] ease-[var(--ease-out)] lg:opacity-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:opacity-100" />
          )}
        </div>

        {/* TOP ZONE: High-contrast Dark Navy Editorial Badge (ХІТ / NEW) + Bare Heart aligned on one horizontal centerline */}
        <div
          className={`pointer-events-none relative z-20 flex items-center justify-between gap-2 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:-translate-y-3 lg:opacity-0 lg:delay-[100ms] lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:translate-y-0 lg:group-has-[:focus-visible]:opacity-100 ${
            seamlessDark
              ? "p-4 sm:p-5 lg:px-6 lg:pt-3.5 lg:pb-6"
              : compact
                ? "p-4 sm:p-5"
                : "p-4 sm:p-5 lg:p-6"
          }`}
        >
          <div className="flex flex-col items-start">
            {product.badge ? (
              <span
                className={`border-l-2 border-accent bg-ink/95 leading-none font-bold text-accent uppercase ${
                  compact
                    ? "px-3 py-1.5 text-(length:--sb-font-micro) tracking-[0.16em] sm:text-[12px]"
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
                    ? "px-3 py-1.5 text-[13px] tracking-[0.12em] lg:text-[14px]"
                    : "px-3.5 py-1.5 text-[13px] tracking-[0.12em] lg:text-[14px]"
                }`}
              >
                {product.variants[0]?.label[lang]}
              </span>
            ) : null}
          </div>

          <WishlistButton
            productId={product.id}
            className="btn-tactile pointer-events-auto flex h-[44px] w-[44px] items-center justify-center drop-shadow-[0_1px_4px_rgba(14,22,30,0.5)] transition-colors lg:pointer-events-none lg:group-hover:pointer-events-auto lg:group-focus-within:pointer-events-auto"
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
              ? "sb-shadow-text-on-image px-4 pt-3 pb-3 sm:px-5 lg:px-6 lg:pt-6 lg:pb-3"
              : compact
                ? "sb-shadow-text-on-image p-4 sm:p-5"
                : "sb-shadow-text-on-image p-4 sm:p-5 lg:p-6"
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
                  ? "line-clamp-1 font-medium tracking-[0.01em] lg:line-clamp-2 lg:text-center"
                  : "line-clamp-2 font-semibold"
              } ${
                compact
                  ? "sb-card-title"
                  : fillHeight
                    ? "text-2xl sm:text-2xl lg:text-[32px]"
                    : seamlessDark
                      ? "text-[1.45rem] sm:text-[1.65rem] lg:text-[26px] xl:text-[28px]"
                      : "text-[1.45rem] sm:text-[1.65rem] lg:text-[32px]"
              }`}
            >
              {titleOverride ?? (product.line ? product.line[lang] : product.name[lang])}
            </h3>
          ) : (
            <Link
              href={`/product/${product.id}`}
              draggable={false}
              className={`pointer-events-auto block font-display leading-[1.08] text-pearl transition-colors ${
                seamlessDark
                  ? "line-clamp-1 font-medium tracking-[0.01em] lg:line-clamp-2 lg:text-center"
                  : "line-clamp-2 font-semibold"
              } ${
                compact
                  ? "sb-card-title"
                  : fillHeight
                    ? "text-2xl sm:text-2xl lg:text-[32px]"
                    : seamlessDark
                      ? "text-[1.45rem] sm:text-[1.65rem] lg:text-[26px] xl:text-[28px]"
                      : "text-[1.45rem] sm:text-[1.65rem] lg:text-[32px]"
              }`}
            >
              {titleOverride ?? (product.line ? product.line[lang] : product.name[lang])}
            </Link>
          )}

          {/* Product Type & Volume (always visible at rest in catalog for instant comparison) */}
          {showTypeAtRest && (
            <p className="mt-1 truncate text-[15px] font-medium tracking-[0.01em] text-pearl/85 sm:text-[16px]">
              {product.productType[lang]}
              {product.variants[0] ? ` · ${product.variants[0].label[lang]}` : ""}
            </p>
          )}

          {/* Short Tagline (on seamlessDark hidden on mobile; expands on desktop hover at 150ms delay with uniform 2-line height) */}
          <div
            className={`${
              seamlessDark ? "hidden lg:grid" : "grid"
            } grid-rows-[1fr] transition-all duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-rows-[0fr] lg:opacity-0 lg:delay-[150ms] lg:group-hover:grid-rows-[1fr] lg:group-hover:opacity-100 lg:group-has-[:focus-visible]:grid-rows-[1fr] lg:group-has-[:focus-visible]:opacity-100`}
          >
            <div className={`overflow-hidden ${seamlessDark ? "lg:text-center" : ""}`}>
              {hoverSubtitle && (
                <p className="mt-1.5 text-xs font-semibold tracking-[0.14em] text-accent uppercase">
                  {hoverSubtitle}
                  {seamlessDark && product.variants[0]
                    ? ` · ${product.variants[0].label[lang]}`
                    : ""}
                </p>
              )}
              <p
                className={`${hoverSubtitle ? "mt-1" : "mt-1 lg:mt-1.5"} mb-1 line-clamp-2 text-sm leading-[1.38] text-pearl/88 ${
                  seamlessDark ? "lg:mb-1 lg:min-h-[2.76em]" : compact ? "lg:mb-6 lg:min-h-0" : "lg:mb-5 lg:min-h-0"
                }`}
              >
                {hoverDescription ?? product.shortTagline[lang]}
              </p>
            </div>
          </div>

          {/* Price (on seamlessDark desktop: centered at rest with extra 4px breathing room, glides to bottom-left on hover) */}
          <div
            className={`relative mt-1 flex items-center justify-between gap-3 transition-[margin] duration-300 ${
              seamlessDark
                ? "lg:mt-2.5 lg:group-hover:mt-1.5 lg:group-has-[:focus-visible]:mt-1.5"
                : "lg:mt-1.5"
            }`}
          >
            {seamlessDark && (
              <span
                aria-hidden="true"
                className="hidden lg:block lg:flex-1 lg:transition-[flex-grow] lg:duration-400 lg:ease-[cubic-bezier(0.22,1,0.36,1)] lg:group-hover:grow-0 lg:group-has-[:focus-visible]:grow-0"
              />
            )}
            <span
              className={`leading-none font-semibold tracking-wide text-accent transition-colors duration-300 lg:group-hover:text-pearl ${
                compact ? "sb-product-price" : "text-xl lg:text-xl"
              }`}
            >
              <Price value={product.price} lang={lang} />
            </span>
            {seamlessDark && (
              <span aria-hidden="true" className="hidden lg:block lg:flex-1" />
            )}

            <div
              className={`pointer-events-auto flex items-center gap-2 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] lg:pointer-events-none lg:-my-3 lg:translate-y-2 lg:opacity-0 lg:delay-75 lg:group-hover:pointer-events-auto lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-focus-within:pointer-events-auto lg:group-has-[:focus-visible]:pointer-events-auto lg:group-has-[:focus-visible]:translate-y-0 lg:group-has-[:focus-visible]:opacity-100 ${
                seamlessDark ? "lg:absolute lg:right-0" : ""
              }`}
            >
              <button
                type="button"
                onClick={handleQuickAdd}
                aria-label={t("common.addToCart")}
                className={`flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center drop-shadow-[0_1px_4px_rgba(14,22,30,0.55)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-75 ${
                  justAdded
                    ? "scale-115 text-accent"
                    : "text-accent hover:scale-105 hover:text-pearl"
                }`}
              >
                {justAdded ? (
                  <Check className="h-[29px] w-[29px]" strokeWidth={2.2} />
                ) : (
                  <BoutiqueBagIcon className="h-[29px] w-[29px]" strokeWidth={1.75} />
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
            srcSet={imageSrcSet(displayImage)}
            sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, 92vw"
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
              className={`rounded-full px-2.5 py-1 sb-micro font-bold tracking-[0.14em] uppercase backdrop-blur-md sm:px-3 ${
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
        <IconButton
          variant="solid"
          size="sm"
          icon={Plus}
          iconStrokeWidth={2.2}
          onClick={() => addProductToCart(product.id, 1, 0)}
          aria-label={t("common.addToCart")}
          className="absolute bottom-2.5 right-2.5 rounded-full shadow-lg lg:hidden"
        />

        {/* Desktop Floating Quick-Add Bar on Hover */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 hidden translate-y-3 opacity-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100 lg:block">
          <button
            type="button"
            onClick={() => addProductToCart(product.id, 1, 0)}
            className="btn-tactile pointer-events-auto flex w-full items-center justify-center gap-2 rounded-full bg-ink/95 px-4 py-3 text-(length:--sb-font-micro) font-bold tracking-[0.16em] text-surface uppercase shadow-xl backdrop-blur-md hover:bg-accent hover:text-ink"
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
