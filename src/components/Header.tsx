"use client";

import { User } from "lucide-react";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import { IconButton } from "@/components/ui";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { assetPath } from "@/lib/assets";
import {
  sanitizeSafeHref,
  type AnnouncementBarConfig,
} from "@/lib/seo-config";

type HeaderTheme = "hero" | "paper" | "parchment" | "surface" | "navy" | "sapphire";

const THEME_BAR_CLASS: Record<HeaderTheme, string> = {
  hero: "bg-transparent text-ink",
  paper: "bg-paper/96 text-ink",
  parchment: "bg-parchment/96 text-ink",
  surface: "bg-surface/96 text-ink",
  navy: "bg-ink/96 text-pearl",
  sapphire: "bg-espresso/96 text-pearl",
};

export function Header({
  announcement,
}: {
  announcement?: AnnouncementBarConfig;
}) {
  const pathname = usePathname();
  const { lang, setLang, t, cartCount, user, openOverlay } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [sectionTheme, setSectionTheme] = useState<HeaderTheme>("hero");
  const [hideOnMobile, setHideOnMobile] = useState(false);

  const isHome = pathname === "/" || pathname === "/home-v2";
  const isProductPage = pathname.startsWith("/product/");
  const isParchmentRoute =
    isProductPage ||
    pathname === "/catalog" ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/quiz") ||
    pathname.startsWith("/atelier") ||
    pathname.startsWith("/journal") ||
    pathname.startsWith("/contacts");

  const defaultRouteTheme: HeaderTheme = isHome
    ? "hero"
    : isParchmentRoute
      ? "parchment"
      : "paper";

  // Synchronously reset tracked theme on route change so the first paint never flashes the previous route's theme
  const [trackedPathname, setTrackedPathname] = useState(pathname);
  if (trackedPathname !== pathname) {
    setTrackedPathname(pathname);
    setSectionTheme(defaultRouteTheme);
    setScrolled(false);
    setHideOnMobile(false);
  }

  useEffect(() => {
    let rafId = 0;
    let initRaf1 = 0;
    let initRaf2 = 0;
    let cachedSections: HTMLElement[] = [];

    const refreshSections = () => {
      cachedSections = Array.from(document.querySelectorAll<HTMLElement>("[data-header-theme]"));
    };

    const sampleHeaderState = () => {
      rafId = 0;
      const isScrolledNow = window.scrollY > 24;
      setScrolled((prev) => (prev === isScrolledNow ? prev : isScrolledNow));

      if (cachedSections.length === 0 || !cachedSections.every((el) => el.isConnected)) {
        refreshSections();
      }
      const sampleY = 66; // vertical midpoint of the 68px nav bar below the 32px announcement bar
      let detected: HeaderTheme = defaultRouteTheme;
      let shouldHideMobile = false;

      // The Home hero is sticky and later sections slide over it, so several themed
      // elements can overlap the nav bar. Later DOM nodes paint on top: keep the last match.
      for (const el of cachedSections) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= sampleY && rect.bottom > sampleY) {
          const val = el.dataset.headerTheme as HeaderTheme | undefined;
          if (val && val in THEME_BAR_CLASS) {
            detected = val;
          }
          if (el.dataset.hideMobileHeader === "true") {
            shouldHideMobile = true;
          }
        }
      }

      setSectionTheme((prev) => (prev === detected ? prev : detected));
      setHideOnMobile((prev) => (prev === shouldHideMobile ? prev : shouldHideMobile));
    };

    const scheduleSample = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(sampleHeaderState);
      }
    };

    const onResize = () => {
      refreshSections();
      scheduleSample();
    };

    // Wait 2 animation frames after route change so Next.js finishes resetting scrollY=0
    // before sampling sections (prevents flashing dark navy when navigating from a scrolled page to Home)
    initRaf1 = window.requestAnimationFrame(() => {
      initRaf2 = window.requestAnimationFrame(() => {
        refreshSections();
        sampleHeaderState();
      });
    });

    window.addEventListener("scroll", scheduleSample, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      if (initRaf1) window.cancelAnimationFrame(initRaf1);
      if (initRaf2) window.cancelAnimationFrame(initRaf2);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleSample);
      window.removeEventListener("resize", onResize);
    };
  }, [pathname, defaultRouteTheme]);

  // Primary nav links on desktop: Catalog, Ritual, Atelier & Journal
  const navLinks = [
    { href: "/catalog", label: t("nav.catalog"), match: (p: string) => p === "/catalog" },
    { href: "/quiz", label: t("nav.quiz"), match: (p: string) => p.startsWith("/quiz") },
    { href: "/atelier", label: t("nav.atelier"), match: (p: string) => p.startsWith("/atelier") },
    { href: "/journal", label: t("nav.journal"), match: (p: string) => p.startsWith("/journal") },
  ];

  const restTheme: HeaderTheme = isParchmentRoute ? "parchment" : "paper";
  const effectiveTheme: HeaderTheme = isHome
    ? sectionTheme === "parchment" && !scrolled
      ? "hero"
      : sectionTheme
    : sectionTheme === "hero"
      ? restTheme
      : sectionTheme;

  const isDarkTheme = effectiveTheme === "navy" || effectiveTheme === "sapphire";

  const navBarClass = isHome && effectiveTheme === "hero"
    ? "bg-transparent text-ink"
    : scrolled
      ? THEME_BAR_CLASS[effectiveTheme]
      : isHome
        ? "bg-transparent text-ink"
        : effectiveTheme === "parchment"
          ? "bg-parchment text-ink"
          : THEME_BAR_CLASS[effectiveTheme];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        hideOnMobile
          ? "-translate-y-full opacity-0 pointer-events-none lg:translate-y-0 lg:opacity-100 lg:pointer-events-auto"
          : "opacity-100"
      }`}
    >
      {/* Act 0A: Ultra-slim Seamless Marquee Announcement Bar (32px, editable in /admin/seo) */}
      {(announcement?.enabled ?? true) && (() => {
        const promoText =
          lang === "uk"
            ? announcement?.textUk?.trim() ||
              "Безкоштовна доставка Новою Поштою від 2 000 ₴ · Промокод SOPHIE10 на −10%"
            : announcement?.textEn?.trim() ||
              "Complimentary Nova Poshta delivery from 2,000\u202F₴ · Code SOPHIE10 for −10%";
        if (!promoText) return null;
        const safeHref = sanitizeSafeHref(announcement?.href) ?? "/catalog";

        const renderTrack = (ariaHidden?: boolean) => (
          <div
            aria-hidden={ariaHidden || undefined}
            className="flex shrink-0 items-center"
          >
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="inline-flex shrink-0 items-center">
                <span className="whitespace-nowrap px-6 sm:px-9">{promoText}</span>
                <span className="text-aqua/65" aria-hidden="true">
                  ✦
                </span>
              </span>
            ))}
          </div>
        );

        const marqueeContent = (
          <div className="animate-announcement-marquee items-center">
            {renderTrack(false)}
            {renderTrack(true)}
          </div>
        );

        return (
          <div className="announcement-marquee-wrap isolate flex h-[var(--sb-announcement-height)] w-full items-center overflow-hidden bg-ink text-[11px] font-medium tracking-[0.11em] text-pearl/92 uppercase [contain:layout_paint] sm:text-[12px] sm:tracking-[0.13em] xl:text-[13px]">
            {safeHref ? (
              <Link
                href={safeHref}
                aria-label={promoText}
                className="flex h-full w-full items-center overflow-hidden transition-colors hover:text-aqua"
              >
                {marqueeContent}
              </Link>
            ) : (
              marqueeContent
            )}
          </div>
        );
      })()}

      {/* Act 0B: Translucent Section-Adaptive Navigation Bar (isolated compositor layer to prevent backdrop-filter flicker under marquee) */}
      <div className={`isolate ${scrolled ? "transition-colors duration-300 " : ""}${navBarClass}`}>
        <div className="grid h-[var(--sb-nav-height)] w-full grid-cols-3 items-center px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:px-8 xl:px-10">
          {/* Left: Desktop Monogram + Wordmark (spacer on mobile to keep wordmark centered) */}
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              prefetch={true}
              aria-label="Sophie Bilynska Atelier"
              className="group hidden items-center lg:flex"
            >
              <img
                src={assetPath("/assets/logo/wordmark-black.png")}
                alt="Sophie Bilynska Cosmetics"
                width={172}
                height={40}
                decoding="async"
                className={`h-10 w-auto object-contain transition-opacity duration-300 group-hover:opacity-90 ${
                  isDarkTheme ? "hidden" : "block"
                }`}
              />
              <img
                src={assetPath("/assets/logo/wordmark-white.png")}
                alt="Sophie Bilynska Cosmetics"
                width={172}
                height={40}
                decoding="async"
                className={`h-10 w-auto object-contain transition-opacity duration-300 group-hover:opacity-90 ${
                  isDarkTheme ? "block" : "hidden"
                }`}
              />
            </Link>
          </div>

          {/* Center: Mobile Centered Wordmark / Desktop 4-Link Nav */}
          <div className="flex justify-center">
            <Link
              href="/"
              prefetch={true}
              aria-label="Sophie Bilynska Atelier"
              className="flex min-h-[44px] items-center lg:hidden"
            >
              <img
                src={assetPath("/assets/logo/wordmark-black.png")}
                alt="Sophie Bilynska Cosmetics"
                width={138}
                height={32}
                decoding="async"
                className={`h-8 w-auto object-contain ${
                  isDarkTheme ? "hidden" : "block"
                }`}
              />
              <img
                src={assetPath("/assets/logo/wordmark-white.png")}
                alt="Sophie Bilynska Cosmetics"
                width={138}
                height={32}
                decoding="async"
                className={`h-8 w-auto object-contain ${
                  isDarkTheme ? "block" : "hidden"
                }`}
              />
            </Link>

            <nav
              aria-label="Primary"
              className="hidden items-center lg:grid lg:w-[380px] lg:grid-cols-4 xl:w-[420px]"
            >
              {navLinks.map((item) => {
                const active = item.match(pathname);
                return (
                  <div key={item.href} className="flex justify-center">
                    <Link
                      href={item.href}
                      prefetch={true}
                      className={`relative whitespace-nowrap py-2 text-[0.8125rem] font-semibold tracking-[0.09em] uppercase transition-colors xl:text-[0.875rem] xl:tracking-[0.1em] ${
                        active
                          ? "text-accent"
                          : isDarkTheme
                            ? "text-pearl/80 hover:text-pearl"
                            : "text-ink-soft/85 hover:text-ink"
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <motion.span
                          layoutId="desktop-nav-underline"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          className="absolute inset-x-0 bottom-0 h-[2px] rounded-none bg-accent"
                        />
                      )}
                    </Link>
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Right: UA / EN on all screens; Account + Bag on desktop only (mobile Bag lives in MobileBottomBar) */}
          <div className="flex items-center justify-end gap-3 lg:gap-4">
            {/* Minimalist slash UA / EN switcher (44px touch targets on mobile) */}
            <div className="flex items-center gap-0.5 text-[13px] font-semibold tracking-[0.1em] uppercase lg:gap-1.5 lg:text-[14px]">
              <button
                type="button"
                onClick={() => setLang("uk")}
                className={`inline-flex min-h-[44px] min-w-[36px] items-center justify-center px-1.5 py-1 transition-colors lg:min-h-0 lg:min-w-0 lg:px-0 ${
                  lang === "uk"
                    ? isDarkTheme
                      ? "text-pearl"
                      : "text-ink"
                    : isDarkTheme
                      ? "text-pearl/70 hover:text-pearl"
                      : "text-muted hover:text-ink"
                }`}
              >
                UA
              </button>
              <span className={isDarkTheme ? "text-pearl/35" : "text-line-strong"} aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`inline-flex min-h-[44px] min-w-[36px] items-center justify-center px-1.5 py-1 transition-colors lg:min-h-0 lg:min-w-0 lg:px-0 ${
                  lang === "en"
                    ? isDarkTheme
                      ? "text-pearl"
                      : "text-ink"
                    : isDarkTheme
                      ? "text-pearl/70 hover:text-pearl"
                      : "text-muted hover:text-ink"
                }`}
              >
                EN
              </button>
            </div>

            {/* Desktop Account icon: always opens the wide desktop Account slide-over panel */}
            <IconButton
              size="sm"
              variant={isDarkTheme ? "inverse" : "ghost"}
              onClick={() => openOverlay("account")}
              aria-label={t("nav.account")}
              className={`relative hidden border-0 lg:flex ${
                isDarkTheme ? "hover:bg-pearl/10 hover:text-pearl" : ""
              }`}
            >
              <User className="h-[19px] w-[19px]" strokeWidth={1.7} />
              {user && (
                <span
                  aria-hidden="true"
                  className={`absolute right-2 top-2 h-2 w-2 rounded-none bg-accent ring-2 ${
                    isDarkTheme ? "ring-ink" : "ring-surface"
                  }`}
                />
              )}
            </IconButton>

            {/* Desktop Cart trigger (sharp 90° architectural button matching global design system) */}
            <button
              type="button"
              onClick={() => openOverlay("cart")}
              aria-label={t("nav.cart")}
              className={`btn-tactile group relative hidden h-10 items-center gap-2.5 rounded-none border px-4 lg:flex ${
                isDarkTheme
                  ? "border-pearl/25 bg-transparent text-pearl hover:border-accent hover:bg-accent hover:text-ink"
                  : "border-ink bg-ink text-surface hover:border-accent hover:bg-accent hover:text-ink"
              }`}
            >
              <BoutiqueBagIcon className="h-[16px] w-[16px]" strokeWidth={1.8} />
              <span className="text-[14px] font-semibold tracking-[0.1em] uppercase">
                {t("nav.cart")}
              </span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-none bg-accent px-1.5 text-[12px] font-bold text-ink transition-colors group-hover:bg-ink group-hover:text-pearl">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
