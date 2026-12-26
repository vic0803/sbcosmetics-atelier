"use client";

import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { ArrowRight } from "lucide-react";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import { Button, ButtonLink } from "@/components/ui";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Price } from "@/components/Price";
import { useStore } from "@/context/StoreContext";
import type { Product } from "@/data/products";
import { assetPath } from "@/lib/assets";
import { imageSrcSet, imageVariant } from "@/lib/responsive-image";

interface Chapter {
  num: string;
  title: { uk: string; en: string };
  desc: { uk: string; en: string };
}

const CHAPTERS: Chapter[] = [
  {
    num: "1",
    title: {
      uk: "Зволоження та заспокоєння",
      en: "Hydration & Soothing",
    },
    desc: {
      uk: "Вода, бетаїн, D-пантенол та екстракт алое вера — інтенсивне зволоження, свіжість і відновлення комфорту шкіри.",
      en: "Purified water, betaine, D-panthenol & aloe vera extract — deep hydration, freshness, and calm recovery.",
    },
  },
  {
    num: "2",
    title: {
      uk: "Живлення без обтяження",
      en: "Weightless Nourishment",
    },
    desc: {
      uk: "Олії солодкого мигдалю та виноградних кісточок дарують м'якість і живлення без липкості й жирного блиску.",
      en: "Sweet almond and grapeseed oils deliver velvety softness and nourishment with zero heavy film.",
    },
  },
  {
    num: "3",
    title: {
      uk: "Захист та відновлення",
      en: "Protection & Barrier Repair",
    },
    desc: {
      uk: "Екстракт зеленого чаю та гідролізат протеїнів пшениці забезпечують антиоксидантний захист і підтримку природного бар'єру.",
      en: "Green tea extract and hydrolyzed wheat proteins provide antioxidant defense and natural barrier support.",
    },
  },
  {
    num: "4",
    title: {
      uk: "Ароматерапія та легка текстура",
      en: "Aromatherapy & Light Finish",
    },
    desc: {
      uk: "Ефірна олія лаванди та ультралегка формула — миттєве поглинання й комфорт на весь день для всіх типів шкіри (12+).",
      en: "Lavender essential oil in an ultra-light formula — instant absorption and all-day comfort for every skin type (12+).",
    },
  },
];

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}

export function CreamAlchemySection({ product }: { product?: Product }) {
  const { lang, addProductToCart, openOverlay } = useStore();
  const prefersReducedMotion = useSafeReducedMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const hintRef = useRef<HTMLSpanElement | null>(null);

  // Direct DOM refs for 60fps scroll-choreographed animations (zero React re-renders during scroll)
  const introLine1Ref = useRef<HTMLParagraphElement | null>(null);
  const introLine2Ref = useRef<HTMLParagraphElement | null>(null);
  const introLine3Ref = useRef<HTMLParagraphElement | null>(null);
  const finaleBlockRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeBarRef = useRef<HTMLSpanElement | null>(null);

  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);

  // Lazy-activate video preload only when user scrolls within 900px of this section (protects Hero LCP)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoadVideo(true);
          io.disconnect();
        }
      },
      { rootMargin: "900px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Silky 60fps scroll-scrub engine (zero forced layout thrashing, zero React re-renders, damped video seek):
  // - Caches all layout metrics on mount / resize / lang change (never reads offsetHeight/clientHeight during scroll)
  // - Performs all DOM reads BEFORE any style writes
  // - Smoothly eases video.currentTime in a self-stopping rAF loop (0% CPU when idle)
  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const video = videoRef.current;
    if (!section || !sticky || !video) return;

    let rafId = 0;
    let isDesktop = window.innerWidth >= 1024;
    let stickyOffset = isDesktop ? 100 : 0;
    let scrollSpan = 1;
    let chapterMetrics: { top: number; height: number }[] = [];

    let targetTime = 0;
    let smoothedTime = 0;
    let lastChapter = -1;

    const applyChapterVisuals = (idx: number) => {
      if (!isDesktop || idx === lastChapter) return;
      lastChapter = idx;
      for (let i = 0; i < CHAPTERS.length; i++) {
        const el = chapterRefs.current[i];
        if (el) {
          el.style.opacity = i === idx ? "1" : "0.74";
        }
      }
      const bar = activeBarRef.current;
      const metric = chapterMetrics[idx];
      if (bar && metric) {
        bar.style.transform = `translate3d(0, ${metric.top}px, 0)`;
        bar.style.height = `${metric.height}px`;
      }
    };

    const measure = () => {
      isDesktop = window.innerWidth >= 1024;
      stickyOffset = isDesktop ? 100 : 0;
      scrollSpan = Math.max(1, section.offsetHeight - sticky.offsetHeight);

      if (isDesktop) {
        chapterMetrics = CHAPTERS.map((_, i) => {
          const el = chapterRefs.current[i];
          if (!el) return { top: 0, height: 0 };
          return {
            top: el.offsetTop + 2,
            height: Math.max(20, el.offsetHeight - 4),
          };
        });
        const current = lastChapter < 0 ? 0 : lastChapter;
        lastChapter = -1;
        applyChapterVisuals(current);
      }
    };

    const seekVideo = (time: number) => {
      if (
        video.readyState >= 2 &&
        !video.seeking &&
        Math.abs(video.currentTime - time) > 0.014
      ) {
        try {
          video.currentTime = time;
        } catch {
          // Ignore Safari transient seek errors before buffer is ready
        }
      }
    };

    const applyLineFloatUp = (
      el: HTMLElement | null,
      p: number,
      start: number,
      end: number,
      liftPx: number
    ) => {
      if (!el) return;
      const t = easeOutCubic(clamp01((p - start) / (end - start)));
      el.style.opacity = String(Math.max(0, 1 - t * 1.35));
      el.style.transform = `translate3d(0, ${(-t * liftPx).toFixed(1)}px, 0)`;
    };

    // Non-linear cinematic scrub curve: silky slow-motion fall + generous 8% finale hold on the finished cream jar
    const mapDesktopScrollToVideo = (p: number): number => {
      const stops: [number, number][] = [
        [0.0, 0.0],
        [0.05, 0.08], // 0–5%: jar + intro text
        [0.27, 0.36], // 5–27%: ingredients rising
        [0.42, 0.49], // 27–42%: full bouquet revealed
        [0.49, 0.52], // 42–49%: cinematic mid-air pause
        [0.71, 0.67], // 49–71%: silky slow-motion fall into the jar
        [0.83, 0.84], // 71–83%: splash & velvety cream formation
        [0.92, 1.0], // 83–92%: finished jar + finale settle
      ];
      if (p <= 0) return 0;
      if (p >= 0.92) return 1; // 92–100%: dedicated hold on finished cream composition
      for (let i = 1; i < stops.length; i++) {
        const [p0, v0] = stops[i - 1];
        const [p1, v1] = stops[i];
        if (p <= p1) {
          const localT = (p - p0) / (p1 - p0);
          return v0 + (v1 - v0) * localT;
        }
      }
      return 1;
    };

    let lastTickTs = 0;

    const tick = (now = performance.now()) => {
      rafId = 0;
      const dt = lastTickTs > 0 ? Math.min(0.05, Math.max(0.004, (now - lastTickTs) / 1000)) : 1 / 60;
      lastTickTs = now;

      // 1. SINGLE DOM READ FIRST (prevents forced synchronous layout / thrashing on 4K & mobile)
      const sectionTop = section.getBoundingClientRect().top;

      const p = prefersReducedMotion
        ? 1
        : clamp01((stickyOffset - sectionTop) / scrollSpan);

      // 2. ALL DOM WRITES AFTER READS
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p})`;
      }
      if (hintRef.current) {
        hintRef.current.style.opacity = String(Math.max(0, 1 - p * 8));
      }

      // Intro lines dissolve cleanly bottom -> middle -> top with gentle 14px lift so lines NEVER overlap each other
      if (isDesktop) {
        applyLineFloatUp(introLine3Ref.current, p, 0.03, 0.11, 14);
        applyLineFloatUp(introLine2Ref.current, p, 0.08, 0.16, 14);
        applyLineFloatUp(introLine1Ref.current, p, 0.13, 0.21, 14);
      } else {
        applyLineFloatUp(introLine3Ref.current, p, 0.04, 0.11, 12);
        applyLineFloatUp(introLine2Ref.current, p, 0.09, 0.16, 12);
        applyLineFloatUp(introLine1Ref.current, p, 0.14, 0.21, 12);
      }

      // Finale text choreography:
      // - Desktop (lg+): fades in smoothly at p = 0.82 -> 0.92 as cream settles, then holds 92–100%
      // - Mobile (< 1024px): fades in vertically (+16px -> 0) and toggles inert so hidden CTAs never steal keyboard focus.
      if (finaleBlockRef.current) {
        if (isDesktop) {
          const fadeIn = easeOutCubic(clamp01((p - 0.82) / 0.1));
          finaleBlockRef.current.style.opacity = String(fadeIn);
          finaleBlockRef.current.style.transform = "translate3d(0, 0, 0)";
          finaleBlockRef.current.inert = false;
        } else {
          const ft = easeOutCubic(clamp01((p - 0.64) / 0.16));
          const isVisible = ft > 0.5;
          finaleBlockRef.current.style.opacity = String(ft);
          finaleBlockRef.current.style.transform = `translate3d(0, ${((1 - ft) * 16).toFixed(1)}px, 0)`;
          finaleBlockRef.current.style.pointerEvents = isVisible
            ? "auto"
            : "none";
          finaleBlockRef.current.inert = !isVisible;
        }
      }

      // Desktop-only 4-pillar indicator synced to the rebalanced cinematic phases (zero React re-renders)
      if (isDesktop) {
        const nextChapter = p < 0.23 ? 0 : p < 0.44 ? 1 : p < 0.68 ? 2 : 3;
        applyChapterVisuals(nextChapter);
      }

      // Refresh-rate-normalized damped video scrubbing (feels identical on 60Hz & 120Hz displays)
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const videoP = isDesktop
          ? mapDesktopScrollToVideo(p)
          : clamp01(p / 0.85);
        targetTime = videoP * Math.max(0, video.duration - 0.04);

        const diff = targetTime - smoothedTime;
        if (prefersReducedMotion || Math.abs(diff) < 0.008) {
          smoothedTime = targetTime;
          seekVideo(smoothedTime);
        } else {
          const alpha = 1 - Math.exp(-9.5 * dt);
          smoothedTime += diff * alpha;
          seekVideo(smoothedTime);
          rafId = window.requestAnimationFrame(tick);
        }
      }
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onResize = () => {
      measure();
      scheduleTick();
    };

    const onVideoReady = () => {
      measure();
      scheduleTick();
    };

    const onSeeked = () => {
      if (Math.abs(targetTime - smoothedTime) >= 0.008) {
        scheduleTick();
      } else if (Math.abs(video.currentTime - targetTime) > 0.02) {
        seekVideo(targetTime);
      }
    };

    measure();
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("loadedmetadata", onVideoReady);
    video.addEventListener("loadeddata", onVideoReady);
    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    tick();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("loadedmetadata", onVideoReady);
      video.removeEventListener("loadeddata", onVideoReady);
      window.removeEventListener("scroll", scheduleTick);
      window.removeEventListener("resize", onResize);
    };
  }, [prefersReducedMotion, shouldLoadVideo, lang]);

  const creamPrice = product?.price ?? 950;
  const creamId = product?.id ?? "day-cream";

  return (
    <>
      {/* ==================== MOBILE-ONLY TOP EDITORIAL INTRO (BEFORE SCROLL-SCRUBBED VIDEO) ==================== */}
      <div
        data-header-theme="paper"
        className="bg-ivory px-5 pt-10 pb-2 text-ink lg:hidden"
      >
        <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
          <span className="h-[1.5px] w-6 bg-accent" aria-hidden="true" />
          <span>
            {lang === "uk"
              ? "Алхімія формули · Щоденний крем"
              : "Formula Alchemy · Daily Hydrating Cream"}
          </span>
        </p>

        <div className="my-5 flex justify-center">
          <img
            src={assetPath("/assets/products/day-cream-open-wide.jpg")}
            srcSet={imageSrcSet(assetPath("/assets/products/day-cream-open-wide.jpg"))}
            sizes="(min-width: 1024px) 50vw, 92vw"
            alt={
              lang === "uk"
                ? "Відкритий щоденний зволожувальний крем Sophie Bilynska з алое та пшеницею"
                : "Open Sophie Bilynska Daily Hydrating Cream jar with aloe vera and wheat"
            }
            className="w-full max-w-[370px] object-contain"
          />
        </div>

        <h2 className="font-display text-[1.75rem] leading-[1.06] font-bold tracking-[-0.02em] text-ink uppercase">
          {lang === "uk"
            ? "Від чистих активів до шовковистого крему"
            : "From Pure Actives to Velvety Cream"}
        </h2>

        <div className="mt-5 space-y-3.5">
          {CHAPTERS.map((ch) => (
            <div key={ch.num} className="border-l-2 border-accent pl-3.5">
              <p className="font-display text-[1rem] leading-snug font-bold tracking-[0.05em] text-ink uppercase">
                {ch.title[lang]}
              </p>
              <p className="mt-0.5 text-[1.02rem] leading-[1.25] text-ink-soft">
                {ch.desc[lang]}
              </p>
            </div>
          ))}
        </div>
      </div>

      <section
        ref={sectionRef}
        id="formula-alchemy"
        data-header-theme="paper"
        className={`relative bg-ivory text-ink ${
          prefersReducedMotion
            ? "h-auto"
            : "h-[210svh] lg:h-[calc(100svh-100px+clamp(1800px,225svh,2700px))]"
        }`}
      >
        <div
          ref={stickyRef}
          className="sticky top-0 flex h-[100dvh] w-full items-end overflow-clip bg-ivory pt-[108px] pb-[84px] lg:top-[100px] lg:h-[calc(100svh-100px)] lg:items-center lg:py-4"
        >
        <div className="cream-stage relative z-10 h-full">
        <div className="mx-auto grid h-full min-h-0 w-full grid-cols-1 lg:grid-cols-[minmax(0,58%)_minmax(0,42%)] lg:items-center lg:gap-8 xl:grid-cols-[minmax(0,48%)_minmax(0,52%)] xl:gap-14">
          {/* LEFT COLUMN (Desktop): Zero nested scroll; fluid typography controlled cleanly in globals.css; spatula swatch above eyebrow on >=1800x1200 */}
          <div className="cream-tall-col hidden lg:flex lg:flex-col lg:justify-center">
            <div className="cream-text-col">
              {/* Tall-screen-only (>=1800x1200) flat silky cosmetic spatula smear ABOVE the eyebrow (keeps eyebrow + heading united) */}
              <div className="cream-tall-media mb-6 w-full max-w-[460px]">
                <img
                  src={assetPath("/assets/products/day-cream-swatch.jpg")}
                  srcSet={imageSrcSet(assetPath("/assets/products/day-cream-swatch.jpg"))}
                  sizes="(min-width: 1024px) 34vw, 92vw"
                  alt={
                    lang === "uk"
                      ? "Шовковиста текстура щоденного зволожувального крему Sophie Bilynska"
                      : "Silky texture swatch of Sophie Bilynska Daily Hydrating Cream"
                  }
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full object-contain object-left"
                />
              </div>

              <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span className="h-[1.5px] w-6 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Алхімія формули · Щоденний крем"
                    : "Formula Alchemy · Daily Hydrating Cream"}
                </span>
              </p>

              <h2 className="cream-heading mt-3 font-display font-bold tracking-[-0.02em] text-ink uppercase">
                {lang === "uk" ? (
                  <>
                    <span className="block xl:whitespace-nowrap">Від чистих активів до</span>
                    <span className="block xl:whitespace-nowrap">шовковистого крему</span>
                  </>
                ) : (
                  <>
                    <span className="block xl:whitespace-nowrap">From Pure Actives to</span>
                    <span className="block xl:whitespace-nowrap">Velvety Cream</span>
                  </>
                )}
              </h2>

              {/* 4 Formula Pillars — Pure GPU Sliding Accent Bar (Zero React Re-renders / Zero Layout Projection) */}
              <div className="cream-pillars relative">
                <span
                  ref={activeBarRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 w-[2.5px] bg-accent will-change-transform transition-[transform,height] duration-300 ease-out"
                />
                {CHAPTERS.map((ch, idx) => (
                  <div
                    key={ch.num}
                    ref={(el) => {
                      chapterRefs.current[idx] = el;
                    }}
                    style={{ opacity: idx === 0 ? 1 : 0.74 }}
                    className="pl-4 transition-opacity duration-300"
                  >
                    <p className="cream-pillar-title font-display font-bold tracking-[0.06em] text-ink uppercase">
                      {ch.title[lang]}
                    </p>
                    <p className="cream-pillar-desc mt-1 text-ink-soft">
                      {ch.desc[lang]}
                    </p>
                  </div>
                ))}
              </div>

              {/* Direct CTA + Price: Always Side-by-Side on One Row, Guaranteed Visible Without Nested Scroll */}
              <div className="cream-cta-row flex flex-nowrap items-center gap-3.5">
                <ButtonLink
                  href={`/product/${creamId}`}
                  variant="primary"
                  size="md"
                  iconRight={ArrowRight}
                  className="shrink-0 whitespace-nowrap"
                >
                  {lang === "uk" ? "Переглянути крем" : "Explore Cream"}
                </ButtonLink>

                <Button
                  variant="secondary"
                  size="md"
                  iconLeft={BoutiqueBagIcon}
                  onClick={() => {
                    addProductToCart(creamId);
                    openOverlay("cart");
                  }}
                  className="shrink-0 whitespace-nowrap"
                >
                  {lang === "uk" ? "У кошик · " : "Add · "}
                  <Price value={creamPrice} lang={lang} />
                </Button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (Desktop: Centered Hero 3:4 Video Stage inside the 960px max composition) & UNCROPPED BOTTOM-ANCHORED 3:4 (Mobile) */}
          <div className="relative flex h-full min-h-0 w-full items-end justify-center lg:items-center lg:justify-center">
            <div className="relative aspect-[3/4] max-h-full w-full max-w-[460px] bg-ivory lg:h-[calc(100%-8px)] lg:max-w-full lg:w-auto lg:overflow-clip">
              <video
                ref={videoRef}
                src={
                  shouldLoadVideo
                    ? assetPath("/assets/video/sb-cream-ivory.mp4")
                    : undefined
                }
                poster={imageVariant("/assets/video/sb-cream-ivory-poster.jpg", 1100)}
                muted
                playsInline
                preload={shouldLoadVideo ? "auto" : "none"}
                aria-label={
                  lang === "uk"
                    ? "Інгредієнти перетворюються на щоденний зволожувальний крем Sophie Bilynska"
                    : "Botanical actives transforming into Sophie Bilynska Daily Hydrating Cream"
                }
                className="h-full w-full origin-bottom scale-[1.09] object-contain object-bottom will-change-transform [transform:translateZ(0)] lg:scale-100"
              />

              {/* ==================== OVER-VIDEO MAGIC TEXT LAYER (CENTERED IN EMPTY UPPER ZONE ABOVE JAR) ==================== */}
              {/* 1. Opening 3 lines — dissolve bottom -> middle -> top as ingredients rise */}
              <div className="pointer-events-none absolute inset-x-0 top-[2%] z-20 flex flex-col items-center px-5 text-center lg:top-[22%] lg:px-6 2xl:px-10">
                <p
                  ref={introLine1Ref}
                  className="font-display text-[2.1rem] leading-[1.05] font-bold tracking-[0.06em] text-ink uppercase will-change-transform sm:text-(length:--sb-font-section-title) lg:text-[clamp(2.65rem,3.6svh,4rem)] lg:leading-[1.04]"
                >
                  {lang === "uk" ? (
                    <>
                      Чисті
                      <br className="lg:hidden" />
                      <span className="hidden lg:inline"> </span>
                      активи
                    </>
                  ) : (
                    <>
                      Pure
                      <br className="lg:hidden" />
                      <span className="hidden lg:inline"> </span>
                      Actives
                    </>
                  )}
                </p>
                <p
                  ref={introLine2Ref}
                  className="mt-3 font-display text-[1.45rem] leading-[1.12] font-semibold tracking-[0.14em] text-accent uppercase will-change-transform sm:text-(length:--sb-font-subsection-title) lg:mt-2.5 lg:text-[clamp(1.75rem,2.3svh,2.5rem)] lg:leading-[1.12]"
                >
                  {lang === "uk" ? (
                    <>
                      Холодне
                      <br className="lg:hidden" />
                      <span className="hidden lg:inline"> </span>
                      пресування
                    </>
                  ) : (
                    <>
                      Cold-Pressed
                      <br className="lg:hidden" />
                      <span className="hidden lg:inline"> </span>
                      Oils
                    </>
                  )}
                </p>
                <p
                  ref={introLine3Ref}
                  className="mt-3.5 text-[1.05rem] font-semibold tracking-[0.22em] text-ink-soft uppercase will-change-transform sm:text-(length:--sb-font-lead) lg:mt-3 lg:text-[clamp(1.22rem,1.5svh,1.4rem)] lg:tracking-[0.24em]"
                >
                  {lang === "uk" ? "Ручна робота" : "Handcrafted"}
                </p>
              </div>

              {/* 2. Finale reveal:
                  - Desktop (lg+): pure CSS position:sticky nestled closer to the open cream jar (~40-56px above jar rim)
                  - Mobile (< 1024px): absolute positioned calmly above the jar with stacked CTA buttons */}
              <div className="pointer-events-none absolute inset-x-0 -top-[2%] z-20 lg:top-0 lg:h-[58%] lg:pt-[27%]">
                <div
                  ref={finaleBlockRef}
                  style={{ opacity: prefersReducedMotion ? 1 : 0 }}
                  className="pointer-events-none flex flex-col items-center px-5 text-center will-change-[opacity,transform] lg:sticky lg:top-[22svh] lg:px-6 2xl:px-10"
                >
                  <span className="text-(length:--sb-font-label) font-bold tracking-[0.22em] text-accent uppercase lg:text-[clamp(0.92rem,1.2svh,1.12rem)]">
                    {lang === "uk" ? "Формула готова" : "Signature Formula"}
                  </span>
                  <p className="mt-3 font-display text-[1.45rem] leading-[1.3] font-bold tracking-[0.03em] text-ink uppercase sm:text-[1.75rem] lg:mt-2.5 lg:text-[clamp(1.85rem,2.7svh,2.85rem)] lg:leading-[1.06]">
                    {lang === "uk" ? (
                      <>
                        Щоденний
                        <br />
                        зволожувальний крем
                      </>
                    ) : (
                      <>
                        Daily
                        <br />
                        Hydrating Cream
                      </>
                    )}
                  </p>
                  <p className="mt-2.5 text-(length:--sb-font-label) font-semibold tracking-[0.16em] text-ink-soft uppercase sm:text-(length:--sb-font-body) lg:mt-2.5 lg:text-[clamp(1.08rem,1.35svh,1.25rem)]">
                    {lang === "uk" ? "Оксамитовий фініш" : "Velvet Satin Finish"}
                  </p>

                  {/* Mobile-only stacked larger CTA buttons revealed right after the video animation */}
                  <div className="mt-10 flex w-full max-w-[272px] flex-col gap-5 lg:hidden">
                    <Link
                      href={`/product/${creamId}`}
                      className="btn-tactile inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap bg-ink px-5 py-3 text-(length:--sb-font-label) font-bold tracking-[0.14em] text-pearl uppercase transition-colors hover:bg-accent hover:text-ink"
                    >
                      <span>
                        {lang === "uk" ? "Переглянути крем" : "Explore Cream"}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        addProductToCart(creamId);
                        openOverlay("cart");
                      }}
                      className="btn-tactile inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap border border-ink/35 bg-ivory/95 px-5 py-3 text-(length:--sb-font-label) font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:border-ink hover:bg-ink hover:text-pearl"
                    >
                      <BoutiqueBagIcon
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.8}
                      />
                      <span>
                        {lang === "uk" ? "У кошик · " : "Add · "}
                        <Price value={creamPrice} lang={lang} />
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Scroll hint (fades out immediately on scroll) */}
              {!prefersReducedMotion && (
                <span
                  ref={hintRef}
                  className="pointer-events-none absolute bottom-3 left-1/2 z-20 hidden -translate-x-1/2 text-(length:--sb-font-micro) font-semibold tracking-[0.22em] text-ink/70 uppercase lg:block"
                >
                  {lang === "uk" ? "Гортайте вниз ↓" : "Scroll to explore ↓"}
                </span>
              )}
            </div>
          </div>
        </div>
        </div>

        {/* Full-width bottom mineral-aqua progress hairline */}
        <span
          ref={progressBarRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[3px] origin-left scale-x-0 bg-accent"
        />
      </div>
    </section>
    </>
  );
}
