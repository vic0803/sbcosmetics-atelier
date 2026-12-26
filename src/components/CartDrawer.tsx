"use client";

import { ArrowRight, Check, Minus, Plus, Truck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LUXURY_EASE } from "@/components/MotionPrimitives";
import { useStore } from "@/context/StoreContext";
import { BUNDLES } from "@/data/bundles";
import {
  getRitualPairings,
  PRODUCTS,
  type Product,
} from "@/data/products";
import { formatPrice, type Lang } from "@/lib/format";
import { Price } from "./Price";
import { SlideSheet } from "./SlideSheet";
import { Button, ButtonLink, IconButton } from "./ui";
import { imageSrcSet } from "@/lib/responsive-image";

function formatItemCount(count: number, lang: Lang): string {
  if (lang === "en") {
    return `${count} ${count === 1 ? "item" : "items"}`;
  }
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} засіб`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} засоби`;
  }
  return `${count} засобів`;
}

export function CartDrawer() {
  const {
    activeOverlay,
    closeOverlay,
    lang,
    t,
    resolveProduct,
    cartItems,
    cartCount,
    cartSubtotal,
    promoCode,
    discountAmount,
    cartTotal,
    freeShippingThreshold,
    updateCartQty,
    removeCartItem,
    addProductToCart,
    applyPromo,
    clearPromo,
  } = useStore();

  const [promoOpen, setPromoOpen] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState(false);

  const remaining = Math.max(0, freeShippingThreshold - cartTotal);
  const progress = Math.min(
    100,
    Math.round((cartTotal / freeShippingThreshold) * 100)
  );

  // Collect all product IDs already present in cart (direct or inside bundles)
  const inCartProductIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of cartItems) {
      if (item.kind === "product") {
        ids.add(item.id);
      } else {
        const bundle = BUNDLES.find((b) => b.id === item.id);
        bundle?.productIds.forEach((pid) => ids.add(pid));
      }
    }
    return ids;
  }, [cartItems]);

  // Smart editorial pairing for non-empty cart
  const upsellProduct: Product | undefined = useMemo(() => {
    for (const item of cartItems) {
      if (item.kind === "product") {
        const prod = resolveProduct(item.id);
        if (prod) {
          const match = getRitualPairings(prod).find(
            (p) => !inCartProductIds.has(p.id)
          );
          if (match) return match;
        }
      }
    }
    return (
      PRODUCTS.find(
        (p) => p.badge === "bestseller" && !inCartProductIds.has(p.id)
      ) ?? PRODUCTS.find((p) => !inCartProductIds.has(p.id))
    );
  }, [cartItems, inCartProductIds, resolveProduct]);

  // 2 signature bestsellers for empty bag quick-add
  const emptyBestsellers = useMemo(
    () => PRODUCTS.filter((p) => p.badge === "bestseller").slice(0, 2),
    []
  );

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    if (applyPromo(promoInput)) {
      setPromoInput("");
      setPromoError(false);
      setPromoOpen(false);
    } else {
      setPromoError(true);
    }
  };

  return (
    <SlideSheet
      open={activeOverlay === "cart"}
      onClose={closeOverlay}
      title={t("cart.title")}
      subtitle={cartCount > 0 ? formatItemCount(cartCount, lang) : undefined}
      surface="parchment"
      footer={
        cartItems.length > 0 ? (
          <div>
            <div className="space-y-2 sb-label">
              <div className="flex items-center justify-between text-muted">
                <span>{t("cart.subtotal")}</span>
                <span className="tabular-nums">
                  <Price value={cartSubtotal} lang={lang} />
                </span>
              </div>

              {discountAmount > 0 && (
                <div className="flex items-center justify-between font-medium text-sage">
                  <span className="inline-flex items-center gap-1.5">
                    <span>
                      {t("cart.discount")} ({promoCode})
                    </span>
                    <button
                      type="button"
                      onClick={clearPromo}
                      aria-label={t("cart.promoRemove")}
                      className="text-muted transition-colors hover:text-ink"
                    >
                      <X className="h-3 w-3" strokeWidth={1.8} />
                    </button>
                  </span>
                  <span className="tabular-nums">
                    <Price value={discountAmount} lang={lang} prefix="−" />
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-muted">
                <span>{t("cart.shipping")}</span>
                <span
                  className={
                    remaining === 0
                      ? "font-medium text-sage"
                      : "tabular-nums"
                  }
                >
                  {remaining === 0
                    ? t("cart.shippingFree")
                    : t("cart.shippingCalc")}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-parchment-line pt-3">
                <span className="sb-label font-semibold tracking-[0.14em] text-ink uppercase">
                  {t("cart.total")}
                </span>
                <div className="relative overflow-hidden">
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={cartTotal}
                      initial={{ y: "100%", opacity: 0.25 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{
                        y: "-100%",
                        opacity: 0.25,
                        position: "absolute",
                        top: 0,
                        right: 0,
                      }}
                      transition={{ duration: 0.42, ease: LUXURY_EASE }}
                      className="block font-display text-(length:--sb-font-card-title) leading-none font-bold tracking-[-0.015em] text-ink tabular-nums"
                    >
                      <Price value={cartTotal} lang={lang} />
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <ButtonLink
              href="/checkout"
              onClick={closeOverlay}
              variant="accent"
              size="lg"
              fullWidth
              iconRight={ArrowRight}
              className="mt-4"
            >
              {t("cart.checkout")}
            </ButtonLink>
          </div>
        ) : undefined
      }
    >
      {/* Empty / Filled Cart State */}
      <AnimatePresence mode="wait" initial={false}>
      {cartItems.length === 0 ? (
        <motion.div
          key="cart-empty"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.36, ease: LUXURY_EASE }}
          className="flex flex-col py-4"
        >
          <div className="py-4">
            <h3 className="font-display text-(length:--sb-font-card-title) leading-tight font-bold tracking-[-0.015em] text-ink">
              {t("cart.emptyTitle")}
            </h3>
            <p className="mt-2 text-(length:--sb-font-body) leading-relaxed text-muted">
              {t("cart.emptySub")}
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <ButtonLink
                href="/catalog"
                onClick={closeOverlay}
                variant="accent"
                size="lg"
                fullWidth
                iconRight={ArrowRight}
              >
                {t("hero.ctaPrimary")}
              </ButtonLink>
              <ButtonLink
                href="/quiz"
                onClick={closeOverlay}
                variant="secondary"
                size="md"
                fullWidth
              >
                {t("hero.ctaSecondary")}
              </ButtonLink>
            </div>
          </div>

          {/* 2 Signature Bestsellers for quick-add */}
          {emptyBestsellers.length > 0 && (
            <div className="mt-8 border-t border-parchment-line pt-6">
              <p className="sb-meta font-semibold tracking-[0.16em] text-muted uppercase">
                {t("cart.emptyBestsellers")}
              </p>
              <ul className="mt-4 divide-y divide-parchment-line">
                {emptyBestsellers.map((prod) => {
                  const vol = prod.variants[0]?.label[lang];
                  return (
                    <li
                      key={prod.id}
                      className="flex items-center gap-3.5 py-4 first:pt-0 last:pb-0"
                    >
                      <Link
                        href={`/product/${prod.id}`}
                        onClick={closeOverlay}
                        className="h-[72px] w-[58px] shrink-0 overflow-hidden rounded-none bg-surface-soft"
                      >
                        <img
                          src={prod.image}
                          srcSet={imageSrcSet(prod.image)}
                          sizes="96px"
                          alt={prod.name[lang]}
                          className="h-full w-full object-cover transition-transform duration-[var(--motion-showcase)] hover:scale-[1.04]"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/product/${prod.id}`}
                          onClick={closeOverlay}
                          className="block truncate font-display sb-body font-bold text-ink transition-colors hover:text-accent"
                        >
                          {prod.line ? prod.line[lang] : prod.name[lang]}
                        </Link>
                        <p className="mt-0.5 truncate sb-label text-muted">
                          {prod.productType[lang]}
                          {vol ? ` · ${vol}` : ""}
                        </p>
                        <p className="mt-1 sb-label font-semibold text-ink tabular-nums">
                          <Price value={prod.price} lang={lang} />
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addProductToCart(prod.id, 1, 0)}
                        className="btn-tactile shrink-0 border border-parchment-line px-3.5 py-2 sb-meta font-semibold tracking-[0.12em] text-ink uppercase hover:border-ink hover:bg-ink hover:text-pearl"
                      >
                        + {t("common.quickAdd")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </motion.div>
      ) : (
        <motion.div
          key="cart-filled"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.36, ease: LUXURY_EASE }}
        >
          {/* Free Shipping Progress — Hairline editorial bar, no box */}
          <div className="mb-6 border-b border-parchment-line pb-4">
            <div className="flex items-center gap-2 sb-label">
              {remaining === 0 ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-sage"
                    strokeWidth={2}
                  />
                  <span className="font-medium text-sage">
                    {t("common.freeShippingUnlocked")}
                  </span>
                </>
              ) : (
                <>
                  <Truck
                    className="h-3.5 w-3.5 shrink-0 text-accent"
                    strokeWidth={1.6}
                  />
                  <span className="text-ink-soft">
                    {lang === "uk" ? "До безкоштовної доставки ще " : "Add "}
                    <strong className="font-semibold text-ink tabular-nums">
                      <Price value={remaining} lang={lang} />
                    </strong>
                    {lang === "uk"
                      ? ` · НП від ${formatPrice(freeShippingThreshold, lang)}`
                      : ` for free shipping (${formatPrice(freeShippingThreshold, lang)})`}
                  </span>
                </>
              )}
            </div>
            <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-none bg-parchment-line">
              <div
                className={`h-full rounded-none transition-all duration-[var(--motion-showcase)] ease-[var(--ease-out)] ${
                  remaining === 0 ? "bg-sage" : "bg-aqua-dark"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Cart Items */}
          <ul className="divide-y divide-parchment-line">
            <AnimatePresence initial={false}>
            {cartItems.map((item) => {
              if (item.kind === "bundle") {
                const bundle = BUNDLES.find((b) => b.id === item.id);
                if (!bundle) return null;
                return (
                  <motion.li
                    key={`bundle-${bundle.id}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{
                      opacity: 0,
                      height: 0,
                      paddingTop: 0,
                      paddingBottom: 0,
                      x: 16,
                    }}
                    transition={{ duration: 0.36, ease: LUXURY_EASE }}
                    className="flex gap-4 overflow-hidden py-5 first:pt-0"
                  >
                    <div className="h-[104px] w-[84px] shrink-0 overflow-hidden rounded-none bg-surface-soft">
                      <img
                        src={bundle.image}
                        srcSet={imageSrcSet(bundle.image)}
                        sizes="96px"
                        alt={bundle.name[lang]}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="sb-meta font-semibold tracking-[0.14em] text-accent uppercase">
                            {bundle.badge[lang]}
                          </span>
                          <p className="mt-0.5 font-display text-(length:--sb-font-lead) leading-snug font-bold tracking-[-0.01em] text-ink">
                            {bundle.name[lang]}
                          </p>
                          <p className="mt-0.5 line-clamp-1 sb-body-secondary text-muted">
                            {bundle.subtitle[lang]}
                          </p>
                        </div>
                        <IconButton
                          variant="ghost"
                          size="md"
                          icon={X}
                          iconStrokeWidth={1.7}
                          onClick={() => removeCartItem("bundle", bundle.id, 0)}
                          aria-label={t("cart.removeItem")}
                          className="-mr-2.5 -mt-2 text-muted/70"
                        />
                      </div>

                      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                        <div className="-ml-2.5 inline-flex items-center">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty("bundle", bundle.id, 0, -1)
                            }
                            aria-label={lang === "uk" ? "Зменшити кількість" : "Decrease quantity"}
                            className="flex h-11 w-11 items-center justify-center rounded-none text-ink/70 transition-colors hover:text-ink"
                          >
                            <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                          <span className="min-w-6 text-center sb-body font-medium text-ink tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty("bundle", bundle.id, 0, 1)
                            }
                            aria-label={lang === "uk" ? "Збільшити кількість" : "Increase quantity"}
                            className="flex h-11 w-11 items-center justify-center rounded-none text-ink/70 transition-colors hover:text-ink"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>

                        <div className="text-right">
                          {item.qty > 1 && (
                            <p className="sb-label text-muted tabular-nums">
                              <Price value={bundle.bundlePrice} lang={lang} /> /{" "}
                              {t("cart.perUnit")}
                            </p>
                          )}
                          <p className="sb-product-price font-semibold text-ink tabular-nums">
                            <Price value={bundle.bundlePrice * item.qty} lang={lang} />
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.li>
                );
              }

              const product = resolveProduct(item.id);
              if (!product) return null;
              const variant =
                product.variants[item.variantIndex] ?? product.variants[0];
              const unitPrice = variant ? variant.price : product.price;

              return (
                <motion.li
                  key={`prod-${product.id}-${item.variantIndex}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    height: 0,
                    paddingTop: 0,
                    paddingBottom: 0,
                    x: 16,
                  }}
                  transition={{ duration: 0.36, ease: LUXURY_EASE }}
                  className="flex gap-4 overflow-hidden py-5 first:pt-0"
                >
                  <Link
                    href={`/product/${product.id}`}
                    onClick={closeOverlay}
                    className="h-[104px] w-[84px] shrink-0 overflow-hidden rounded-none bg-surface-soft"
                  >
                    <img
                      src={product.image}
                      srcSet={imageSrcSet(product.image)}
                      sizes="96px"
                      alt={product.name[lang]}
                      className="h-full w-full object-cover transition-transform duration-[var(--motion-showcase)] hover:scale-[1.04]"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/product/${product.id}`}
                          onClick={closeOverlay}
                          className="block font-display text-(length:--sb-font-lead) leading-snug font-bold tracking-[-0.01em] text-ink transition-colors hover:text-accent"
                        >
                          {product.line
                            ? product.line[lang]
                            : product.name[lang]}
                        </Link>
                        <p className="mt-0.5 truncate sb-body-secondary text-muted">
                          {product.productType[lang]}
                          {variant ? ` · ${variant.label[lang]}` : ""}
                        </p>
                      </div>
                      <IconButton
                        variant="ghost"
                        size="md"
                        icon={X}
                        iconStrokeWidth={1.7}
                        onClick={() =>
                          removeCartItem(
                            "product",
                            product.id,
                            item.variantIndex
                          )
                        }
                        aria-label={t("cart.removeItem")}
                        className="-mr-2.5 -mt-2 text-muted/70"
                      />
                    </div>

                    <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                      <div className="-ml-2.5 inline-flex items-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(
                              "product",
                              product.id,
                              item.variantIndex,
                              -1
                            )
                          }
                          aria-label={lang === "uk" ? "Зменшити кількість" : "Decrease quantity"}
                          className="flex h-11 w-11 items-center justify-center rounded-none text-ink/70 transition-colors hover:text-ink"
                        >
                          <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                        <span className="min-w-6 text-center sb-body font-medium text-ink tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(
                              "product",
                              product.id,
                              item.variantIndex,
                              1
                            )
                          }
                          aria-label={lang === "uk" ? "Збільшити кількість" : "Increase quantity"}
                          className="flex h-11 w-11 items-center justify-center rounded-none text-ink/70 transition-colors hover:text-ink"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>

                      <div className="text-right">
                        {item.qty > 1 && (
                          <p className="sb-label text-muted tabular-nums">
                            <Price value={unitPrice} lang={lang} /> / {t("cart.perUnit")}
                          </p>
                        )}
                        <p className="sb-product-price font-semibold text-ink tabular-nums">
                          <Price value={unitPrice * item.qty} lang={lang} />
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.li>
              );
            })}
            </AnimatePresence>
          </ul>

          {/* Collapsible Promo Code */}
          <div className="border-t border-parchment-line py-4">
            {promoCode ? (
              <div className="flex items-center justify-between sb-label">
                <span className="font-semibold tracking-[0.1em] text-sage uppercase">
                  {promoCode} · −10%
                </span>
                <button
                  type="button"
                  onClick={clearPromo}
                  className="text-muted underline underline-offset-4 transition-colors hover:text-ink"
                >
                  {t("cart.promoRemove")}
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPromoOpen((prev) => !prev);
                    setPromoError(false);
                  }}
                  aria-expanded={promoOpen}
                  className="flex w-full items-center justify-between py-0.5 text-left sb-label font-medium tracking-[0.12em] text-ink-soft uppercase transition-colors hover:text-ink"
                >
                  <span>{t("cart.promoToggle")}</span>
                  {promoOpen ? (
                    <Minus className="h-3.5 w-3.5 text-muted" strokeWidth={1.7} />
                  ) : (
                    <Plus className="h-3.5 w-3.5 text-muted" strokeWidth={1.7} />
                  )}
                </button>

                <AnimatePresence initial={false}>
                  {promoOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.32, ease: LUXURY_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3">
                        <form
                          onSubmit={handleApplyPromo}
                          className="flex items-stretch gap-2"
                        >
                          <input
                            type="text"
                            value={promoInput}
                            onChange={(e) => {
                              setPromoInput(e.target.value);
                              if (promoError) setPromoError(false);
                            }}
                            aria-label={t("cart.promoPlaceholder")}
                            placeholder={t("cart.promoPlaceholder")}
                            className="min-w-0 flex-1 rounded-none border border-[var(--sb-border-control)] bg-transparent px-3.5 py-2.5 sb-body text-ink placeholder:text-[var(--sb-text-placeholder)] focus:border-[var(--sb-focus-ring)]"
                          />
                          <Button
                            type="submit"
                            variant="secondary"
                            size="sm"
                            className="shrink-0"
                          >
                            {t("cart.promoApply")}
                          </Button>
                        </form>
                        {promoError && (
                          <p className="mt-2 sb-label text-muted">
                            {t("cart.promoInvalid")}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>

          {/* Editorial Ritual Upsell — No Box */}
          {upsellProduct && (
            <div className="border-t border-parchment-line pt-5">
              <p className="sb-meta font-semibold tracking-[0.16em] text-muted uppercase">
                {t("cart.upsellTitle")}
              </p>
              <div className="mt-3.5 flex items-center gap-3.5">
                <Link
                  href={`/product/${upsellProduct.id}`}
                  onClick={closeOverlay}
                  className="h-[72px] w-[58px] shrink-0 overflow-hidden rounded-none bg-surface-soft"
                >
                  <img
                    src={upsellProduct.image}
                    srcSet={imageSrcSet(upsellProduct.image)}
                    sizes="96px"
                    alt={upsellProduct.name[lang]}
                    className="h-full w-full object-cover transition-transform duration-[var(--motion-showcase)] hover:scale-[1.04]"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/product/${upsellProduct.id}`}
                    onClick={closeOverlay}
                    className="block truncate font-display sb-body font-bold text-ink transition-colors hover:text-accent"
                  >
                    {upsellProduct.line
                      ? upsellProduct.line[lang]
                      : upsellProduct.name[lang]}
                  </Link>
                  <p className="mt-0.5 truncate sb-label text-muted tabular-nums">
                    {upsellProduct.variants[0]?.label[lang]
                      ? `${upsellProduct.variants[0].label[lang]} · `
                      : ""}
                    <Price value={upsellProduct.price} lang={lang} />
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addProductToCart(upsellProduct.id, 1, 0)}
                  className="btn-tactile shrink-0 border border-parchment-line px-3.5 py-2 sb-meta font-semibold tracking-[0.12em] text-ink uppercase hover:border-ink hover:bg-ink hover:text-pearl"
                >
                  + {t("common.quickAdd")}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </SlideSheet>
  );
}
