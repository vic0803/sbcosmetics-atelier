"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Price } from "@/components/Price";
import { useStore } from "@/context/StoreContext";
import type { Product } from "@/data/products";
import { assetPath } from "@/lib/assets";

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
  const prefersReducedMotion = useReducedMotion();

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
          el.style.opacity = i === idx ? "1" : "0.38";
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
      el.style.opacity = String(1 - t);
      el.style.transform = `translate3d(0, ${(-t * liftPx).toFixed(1)}px, 0)`;
    };

    const tick = () => {
      rafId = 0;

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

      // Intro lines dissolve cleanly bottom -> middle -> top:
      // - Desktop: 54px upward float at p: 0.03 -> 0.23
      // - Mobile: gentle 12px lift + crisp dissolve (0.04 -> 0.22) so lines melt before rising ingredients reach them
      if (isDesktop) {
        applyLineFloatUp(introLine3Ref.current, p, 0.03, 0.13, 54);
        applyLineFloatUp(introLine2Ref.current, p, 0.08, 0.18, 54);
        applyLineFloatUp(introLine1Ref.current, p, 0.13, 0.23, 54);
      } else {
        applyLineFloatUp(introLine3Ref.current, p, 0.04, 0.12, 12);
        applyLineFloatUp(introLine2Ref.current, p, 0.09, 0.17, 12);
        applyLineFloatUp(introLine1Ref.current, p, 0.14, 0.22, 12);
      }

      // Finale text choreography:
      // - Desktop (lg+): pure opacity fade-in at top-[15%] with ZERO JS counter-translation so it exits
      //   at native compositor 120Hz with zero jitter/jumping on 4K displays.
      // - Mobile (< 1024px): fades in vertically (+16px -> 0) and enables CTA button clicks once visible.
      if (finaleBlockRef.current) {
        if (isDesktop) {
          const fadeIn = easeOutCubic(clamp01((p - 0.74) / 0.18));
          finaleBlockRef.current.style.opacity = String(fadeIn);
          finaleBlockRef.current.style.transform = "translate3d(0, 0, 0)";
        } else {
          const ft = easeOutCubic(clamp01((p - 0.64) / 0.16));
          finaleBlockRef.current.style.opacity = String(ft);
          finaleBlockRef.current.style.transform = `translate3d(0, ${((1 - ft) * 16).toFixed(1)}px, 0)`;
          finaleBlockRef.current.style.pointerEvents =
            ft > 0.5 ? "auto" : "none";
        }
      }

      // Desktop-only 4-pillar indicator (zero React re-renders)
      if (isDesktop) {
        const nextChapter = p < 0.22 ? 0 : p < 0.45 ? 1 : p < 0.68 ? 2 : 3;
        applyChapterVisuals(nextChapter);
      }

      // Smooth damped video scrubbing:
      // - Desktop: completes at p = 0.96 (tiny 4% breath after finale text finishes at 0.92, then releases immediately)
      // - Mobile: unchanged (completes at p = 0.85)
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const videoEndP = isDesktop ? 0.96 : 0.85;
        const videoP = clamp01(p / videoEndP);
        targetTime = videoP * Math.max(0, video.duration - 0.04);

        const diff = targetTime - smoothedTime;
        if (prefersReducedMotion || Math.abs(diff) < 0.008) {
          smoothedTime = targetTime;
          seekVideo(smoothedTime);
        } else {
          smoothedTime += diff * 0.28;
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
        className="bg-[#F5F2EB] px-5 pt-10 pb-2 text-[#16212C] lg:hidden"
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
            alt={
              lang === "uk"
                ? "Відкритий щоденний зволожувальний крем Sophie Bilynska з алое та пшеницею"
                : "Open Sophie Bilynska Daily Hydrating Cream jar with aloe vera and wheat"
            }
            className="w-full max-w-[370px] object-contain"
          />
        </div>

        <h2 className="font-display text-[1.75rem] leading-[1.06] font-bold tracking-[-0.02em] text-[#16212C] uppercase">
          {lang === "uk"
            ? "Від чистих активів до шовковистого крему"
            : "From Pure Actives to Velvety Cream"}
        </h2>

        <div className="mt-5 space-y-3.5">
          {CHAPTERS.map((ch) => (
            <div key={ch.num} className="border-l-2 border-accent pl-3.5">
              <p className="font-display text-[1rem] leading-snug font-bold tracking-[0.05em] text-[#16212C] uppercase">
                {ch.title[lang]}
              </p>
              <p className="mt-0.5 text-[1.02rem] leading-[1.25] text-[#243445]">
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
        className={`relative bg-[#F5F2EB] text-[#16212C] ${
          prefersReducedMotion
            ? "h-auto"
            : "h-[210svh] lg:h-[225svh] screen-4k:h-[calc(100svh+1000px)]"
        }`}
      >
        <div
          ref={stickyRef}
          className="sticky top-0 flex h-[100dvh] w-full items-end overflow-clip bg-[#F5F2EB] pt-[108px] pb-[84px] lg:top-[100px] lg:h-[calc(100svh-100px)] lg:items-center lg:pt-3 lg:pb-2.5"
        >
        <div className="relative z-10 mx-auto grid h-full min-h-0 w-full max-w-[1440px] grid-cols-1 lg:grid-cols-12 lg:items-start lg:gap-6 lg:px-12 screen-4k:max-w-[min(94vw,1920px)] screen-4k:gap-10">
          {/* LEFT COLUMN (Desktop): Borderless Editorial Storytelling, Buttons Level with Travertine Base */}
          <div className="hidden lg:col-span-6 lg:flex lg:h-[calc(100svh-122px)] lg:max-h-[860px] lg:flex-col lg:justify-between lg:pt-2 lg:pb-[calc(min(100svh-122px,860px)*0.0352)] screen-4k:col-span-5 screen-4k:max-h-none screen-4k:pt-10 screen-4k:pb-[calc((100svh-122px)*0.043)]">
            <div>
              <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
                <span className="h-[1.5px] w-6 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Алхімія формули · Щоденний крем"
                    : "Formula Alchemy · Daily Hydrating Cream"}
                </span>
              </p>

              {/* Desktop editorial still-life inset seamlessly blended on #F5F2EB */}
              <div className="mt-2.5 mb-3 flex justify-center screen-4k:mt-6 screen-4k:mb-5 screen-4k:justify-start">
                <img
                  src={assetPath("/assets/products/day-cream-open-wide.jpg")}
                  alt={
                    lang === "uk"
                      ? "Відкритий щоденний зволожувальний крем Sophie Bilynska з алое та пшеницею"
                      : "Open Sophie Bilynska Daily Hydrating Cream jar with aloe vera and wheat"
                  }
                  className="h-[28svh] max-h-[260px] w-auto object-contain screen-4k:h-[24svh] screen-4k:max-h-[340px]"
                />
              </div>

              <h2 className="font-display text-[1.8rem] leading-[1.03] font-bold tracking-[-0.02em] text-[#16212C] uppercase xl:text-[2.02rem] screen-4k:text-[2.95rem]">
                {lang === "uk"
                  ? "Від чистих активів до шовковистого крему"
                  : "From Pure Actives to Velvety Cream"}
              </h2>

              {/* 4 Formula Pillars — Pure GPU Sliding Accent Bar (Zero React Re-renders / Zero Layout Projection) */}
              <div className="relative mt-4 space-y-2.5 screen-4k:mt-7 screen-4k:space-y-4">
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
                    style={{ opacity: idx === 0 ? 1 : 0.38 }}
                    className="pl-4 transition-opacity duration-300"
                  >
                    <p className="font-display text-[1.05rem] leading-tight font-bold tracking-[0.06em] text-[#16212C] uppercase screen-4k:text-[1.16rem] screen-4k:leading-snug">
                      {ch.title[lang]}
                    </p>
                    <p className="mt-0.5 max-w-[590px] text-[1.11rem] leading-[1.15] text-[#243445] screen-4k:text-[1.2rem] screen-4k:leading-[1.35]">
                      {ch.desc[lang]}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Direct CTA + Price: Always Side-by-Side on One Row, Level with the Travertine Stone Slab */}
            <div className="flex flex-nowrap items-center gap-3 pt-4">
              <Link
                href={`/product/${creamId}`}
                className="btn-tactile inline-flex min-h-[48px] shrink-0 items-center gap-2 whitespace-nowrap bg-[#16212C] px-5 py-3 text-xs font-bold tracking-[0.14em] text-pearl uppercase transition-colors hover:bg-accent hover:text-[#16212C] xl:px-6"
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
                className="btn-tactile inline-flex min-h-[48px] shrink-0 items-center gap-2 whitespace-nowrap border border-[#16212C]/35 px-5 py-3 text-xs font-bold tracking-[0.14em] text-[#16212C] uppercase transition-colors hover:border-[#16212C] hover:bg-[#16212C] hover:text-pearl xl:px-6"
              >
                <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                <span>
                  {lang === "uk" ? "У кошик · " : "Add · "}
                  <Price value={creamPrice} lang={lang} />
                </span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN (Desktop: Exact 3:4 Video Directly Below 100px Header, Tight Bottom Margin) & UNCROPPED BOTTOM-ANCHORED 3:4 (Mobile) */}
          <div className="relative flex h-full min-h-0 w-full items-end justify-center lg:col-span-6 lg:items-start lg:justify-end screen-4k:col-span-7">
            <div className="relative aspect-[3/4] max-h-full w-full max-w-[460px] bg-[#F5F2EB] lg:h-[calc(100svh-122px)] lg:max-h-[860px] lg:max-w-full lg:w-auto lg:overflow-clip screen-4k:max-h-none">
              <video
                ref={videoRef}
                src={
                  shouldLoadVideo
                    ? assetPath("/assets/video/sb-cream-ivory.mp4")
                    : undefined
                }
                poster={assetPath("/assets/video/sb-cream-ivory-poster.jpg")}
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
              <div className="pointer-events-none absolute inset-x-0 top-[2%] z-20 flex flex-col items-center px-5 text-center lg:top-[28%] lg:px-6 screen-4k:top-[20%] screen-4k:px-10">
                <p
                  ref={introLine1Ref}
                  className="font-display text-[2.1rem] leading-[1.05] font-bold tracking-[0.06em] text-[#16212C] uppercase will-change-transform sm:text-4xl lg:text-[2.1rem] lg:leading-[1.12] screen-4k:text-[4.25rem] screen-4k:leading-[1.02]"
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
                  className="mt-3 font-display text-[1.45rem] leading-[1.12] font-semibold tracking-[0.14em] text-accent uppercase will-change-transform sm:text-2xl lg:mt-2 lg:text-2xl lg:leading-[1.2] screen-4k:mt-4 screen-4k:text-[2.65rem] screen-4k:leading-[1.1] screen-4k:tracking-[0.12em]"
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
                  className="mt-3.5 text-[1.05rem] font-semibold tracking-[0.22em] text-[#243445] uppercase will-change-transform sm:text-base lg:mt-2 lg:text-sm screen-4k:mt-5 screen-4k:text-[1.45rem] screen-4k:tracking-[0.26em]"
                >
                  {lang === "uk" ? "Ручна робота" : "Handcrafted"}
                </p>
              </div>

              {/* 2. Finale reveal:
                  - Desktop (lg+): pure CSS position:sticky inside the upper-sky track above the jar rim (overflow-clip allows native 120Hz GPU sticking with ZERO JS jitter on 4K!)
                  - Mobile (< 1024px): absolute positioned calmly above the jar with stacked CTA buttons */}
              <div className="pointer-events-none absolute inset-x-0 -top-[2%] z-20 lg:top-0 lg:h-[52%] lg:pt-[15%] screen-4k:h-[50%] screen-4k:pt-[14%]">
                <div
                  ref={finaleBlockRef}
                  style={{ opacity: prefersReducedMotion ? 1 : 0 }}
                  className="pointer-events-none flex flex-col items-center px-5 text-center will-change-[opacity,transform] lg:sticky lg:top-[128px] lg:px-6 screen-4k:top-[136px] screen-4k:px-10"
                >
                  <span className="text-xs font-bold tracking-[0.22em] text-accent uppercase screen-4k:text-[1.15rem]">
                    {lang === "uk" ? "Формула готова" : "Signature Formula"}
                  </span>
                  <p className="mt-3 font-display text-[1.45rem] leading-[1.3] font-bold tracking-[0.03em] text-[#16212C] uppercase sm:text-[1.75rem] lg:mt-2 lg:text-[2.05rem] lg:leading-[1.08] screen-4k:mt-3 screen-4k:text-[3.2rem] screen-4k:leading-[1.05]">
                    {lang === "uk"
                      ? "Щоденний зволожувальний крем"
                      : "Daily Hydrating Cream"}
                  </p>
                  <p className="mt-2.5 text-xs font-semibold tracking-[0.16em] text-[#243445] uppercase sm:text-sm lg:mt-2 screen-4k:mt-3.5 screen-4k:text-[1.3rem]">
                    {lang === "uk" ? "Оксамитовий фініш" : "Velvet Satin Finish"}
                  </p>

                  {/* Mobile-only stacked larger CTA buttons revealed right after the video animation */}
                  <div className="mt-10 flex w-full max-w-[272px] flex-col gap-5 lg:hidden">
                    <Link
                      href={`/product/${creamId}`}
                      className="btn-tactile inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap bg-[#16212C] px-5 py-3 text-xs font-bold tracking-[0.14em] text-pearl uppercase transition-colors hover:bg-accent hover:text-[#16212C]"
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
                      className="btn-tactile inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap border border-[#16212C]/35 bg-[#F5F2EB]/95 px-5 py-3 text-xs font-bold tracking-[0.14em] text-[#16212C] uppercase transition-colors hover:border-[#16212C] hover:bg-[#16212C] hover:text-pearl"
                    >
                      <ShoppingBag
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
                  className="pointer-events-none absolute bottom-3 left-1/2 z-20 hidden -translate-x-1/2 text-[11px] font-semibold tracking-[0.22em] text-[#16212C]/70 uppercase lg:block"
                >
                  {lang === "uk" ? "Гортайте вниз ↓" : "Scroll to explore ↓"}
                </span>
              )}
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
