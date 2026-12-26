"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  ChevronDown,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { getScrollBehavior } from "@/lib/motion";
import { useStore } from "@/context/StoreContext";
import {
  buildRitualRecommendation,
  QUIZ_STEPS,
  type QuizAnswers,
  type QuizExtra,
  type QuizGoal,
  type QuizIntensity,
  type QuizSkinType,
} from "@/data/quiz";
import { LUXURY_EASE } from "./MotionPrimitives";
import { Price } from "./Price";
import { ProductCard } from "./ProductCard";

type StepKey = keyof QuizAnswers;

interface StepDescriptor {
  key: StepKey;
  number: string;
  question: { uk: string; en: string };
  colsClass: string;
  options: Array<{
    value: string;
    label: { uk: string; en: string };
    hint: { uk: string; en: string };
  }>;
}

const STEP_LIST: StepDescriptor[] = [
  {
    key: "skinType",
    number: "01",
    question: QUIZ_STEPS.skinType.question,
    colsClass: "sm:grid-cols-2",
    options: QUIZ_STEPS.skinType.options,
  },
  {
    key: "goal",
    number: "02",
    question: QUIZ_STEPS.goal.question,
    colsClass: "sm:grid-cols-2",
    options: QUIZ_STEPS.goal.options,
  },
  {
    key: "intensity",
    number: "03",
    question: QUIZ_STEPS.intensity.question,
    colsClass: "sm:grid-cols-2",
    options: QUIZ_STEPS.intensity.options,
  },
  {
    key: "extra",
    number: "04",
    question: QUIZ_STEPS.extra.question,
    colsClass: "sm:grid-cols-3",
    options: QUIZ_STEPS.extra.options,
  },
];

const QUIZ_SESSION_KEY = "sb_atelier_quiz_session_v1";
const SILK_ROLL_EASE: [number, number, number, number] = [0.62, 0, 0.22, 1];

function isComplete(answers: Partial<QuizAnswers>): answers is QuizAnswers {
  return Boolean(
    answers.skinType && answers.goal && answers.intensity && answers.extra
  );
}

function readSessionAnswers(): Partial<QuizAnswers> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(QUIZ_SESSION_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    const next: Partial<QuizAnswers> = {};
    for (const step of STEP_LIST) {
      const val = parsed[step.key];
      if (
        typeof val === "string" &&
        step.options.some((opt) => opt.value === val)
      ) {
        (next as Record<string, string>)[step.key] = val;
      }
    }
    return next;
  } catch {
    return {};
  }
}

function writeSessionAnswers(answers: Partial<QuizAnswers>) {
  if (typeof window === "undefined") return;
  try {
    if (Object.keys(answers).length === 0) {
      window.sessionStorage.removeItem(QUIZ_SESSION_KEY);
    } else {
      window.sessionStorage.setItem(QUIZ_SESSION_KEY, JSON.stringify(answers));
    }
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

function splitProtocolTitle(fullTitle: string, lang: "uk" | "en") {
  const ukPrefix = "Ваш ритуал ";
  const isUkPrefixed = lang === "uk" && fullTitle.startsWith(ukPrefix);
  const isEnWrapped =
    lang === "en" &&
    fullTitle.startsWith("Your ") &&
    fullTitle.endsWith(" Protocol");

  return {
    staticPrefix: isUkPrefixed ? "Ваш ритуал" : isEnWrapped ? "Your" : "",
    staticSuffix: isEnWrapped ? "Protocol" : "",
    dynamicTitle: isUkPrefixed
      ? fullTitle.slice(ukPrefix.length)
      : isEnWrapped
        ? fullTitle.slice("Your ".length, -" Protocol".length)
        : fullTitle,
  };
}

export function RitualQuizWidget() {
  const {
    lang,
    user,
    resolveProduct,
    addMultipleProductsToCart,
    saveQuizResult,
    openOverlay,
  } = useStore();

  const [hydrated, setHydrated] = useState(false);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [openStep, setOpenStep] = useState<number | null>(0);
  const isDesktop = useMediaQuery(DESKTOP_QUERY) === true;
  const [restoredCompleted, setRestoredCompleted] = useState(false);
  const [mobileResetting, setMobileResetting] = useState(false);
  const [widthTransitionReady, setWidthTransitionReady] = useState(false);
  const [carouselRevealed, setCarouselRevealed] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showSaveAuthPrompt, setShowSaveAuthPrompt] = useState(false);

  const resultRef = useRef<HTMLDivElement | null>(null);
  const priceBarRef = useRef<HTMLDivElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  // Hydrate completed quiz ONLY from sessionStorage before revealing UI (zero flash of Step 01 on refresh)
  useEffect(() => {
    const restored = readSessionAnswers();
    if (isComplete(restored)) {
      // sessionStorage is browser-only: restoring it after hydration (behind the `hydrated` gate)
      // is what keeps SSR markup identical to the first client render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAnswers(restored);
      setRestoredCompleted(true);
      setCarouselRevealed(true);
      setOpenStep(null);
    } else {
      writeSessionAnswers({});
      setAnswers({});
      setOpenStep(0);
    }
    setHydrated(true);

    // Enable CSS width transitions after initial paint so session-restored layouts
    // mount immediately at 34%/66%, while subsequent Reset transitions smoothly.
    let rafId2 = 0;
    const rafId1 = window.requestAnimationFrame(() => {
      rafId2 = window.requestAnimationFrame(() => {
        setWidthTransitionReady(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(rafId1);
      window.cancelAnimationFrame(rafId2);
    };
  }, []);

  const answeredCount = STEP_LIST.filter((s) => Boolean(answers[s.key])).length;
  const complete = isComplete(answers);
  const progressPct = (answeredCount / STEP_LIST.length) * 100;

  const visibleStepCount = Math.min(STEP_LIST.length, answeredCount + 1);
  const visibleSteps = STEP_LIST.slice(0, visibleStepCount);

  const protocolSignature = complete
    ? `${answers.skinType}-${answers.goal}-${answers.intensity}-${answers.extra}`
    : "";

  const recommendation = useMemo(() => {
    if (!complete) return null;
    const base = buildRitualRecommendation(answers);
    const liveSteps = base.steps.map((stepItem) => {
      const liveProduct =
        resolveProduct(stepItem.product.id) ?? stepItem.product;
      return {
        ...stepItem,
        product: liveProduct,
      };
    });
    const totalPrice = liveSteps.reduce((sum, s) => sum + s.product.price, 0);
    const bundlePrice = Math.round(totalPrice * 0.9);
    return {
      ...base,
      steps: liveSteps,
      totalPrice,
      bundlePrice,
    };
  }, [answers, complete, resolveProduct]);

  const totalStepsCount = recommendation?.steps.length ?? 0;
  const desktopPageCount = Math.max(1, totalStepsCount - 1);

  const syncCarouselState = useCallback(() => {
    const el = carouselRef.current;
    if (!el || totalStepsCount <= 1) {
      setCanScrollPrev(false);
      setCanScrollNext(false);
      setActiveSlide(0);
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(el.scrollLeft < maxScroll - 4);
    if (maxScroll > 0) {
      const ratio = el.scrollLeft / maxScroll;
      const maxIndex = isDesktop
        ? Math.max(1, totalStepsCount - 2)
        : totalStepsCount - 1;
      const idx = Math.round(ratio * maxIndex);
      setActiveSlide(Math.max(0, Math.min(maxIndex, idx)));
    } else {
      setActiveSlide(0);
    }
  }, [totalStepsCount, isDesktop]);

  // New protocol: reset the active dot during render; scroll position + measurement in the effect
  const [prevProtocol, setPrevProtocol] = useState(protocolSignature);
  if (prevProtocol !== protocolSignature) {
    setPrevProtocol(protocolSignature);
    setActiveSlide(0);
  }
  useEffect(() => {
    carouselRef.current?.scrollTo({ left: 0, behavior: "auto" });
    const id = window.setTimeout(syncCarouselState, 80);
    return () => window.clearTimeout(id);
  }, [protocolSignature, syncCarouselState]);

  useEffect(() => {
    if (!carouselRevealed) return;
    const id1 = window.setTimeout(syncCarouselState, 120);
    const id2 = window.setTimeout(syncCarouselState, 760);
    window.addEventListener("resize", syncCarouselState, { passive: true });
    return () => {
      window.clearTimeout(id1);
      window.clearTimeout(id2);
      window.removeEventListener("resize", syncCarouselState);
    };
  }, [carouselRevealed, syncCarouselState]);

  // Open the carousel smoothly right after the monolith finishes gliding into place
  useEffect(() => {
    if (!complete || totalStepsCount === 0) {
      // Part of the timed reveal choreography below (hide -> glide -> reveal after the delay)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCarouselRevealed(false);
      return;
    }
    if (restoredCompleted) {
      setCarouselRevealed(true);
      // On mobile refresh / Back navigation, hide the 4 quiz questions above the header
      // so Step 04's hairline sits cleanly below the header and the full Protocol + Carousel + Price bar fill the screen.
      if (!isDesktop && hydrated) {
        const timerId = window.setTimeout(() => {
          const el = resultRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const headerOffset = 102; // 96px fixed header + 6px clean gap
          let targetTop = window.scrollY + rect.top - headerOffset;
          const bar = priceBarRef.current;
          if (bar) {
            const projectedBarBottom =
              bar.getBoundingClientRect().bottom - (targetTop - window.scrollY);
            const maxBarBottom = window.innerHeight - 81; // 72px dock + 9px clean gap
            if (projectedBarBottom > maxBarBottom) {
              targetTop += projectedBarBottom - maxBarBottom;
            }
          }
          window.scrollTo({ top: Math.max(0, targetTop), behavior: "auto" });
        }, 40);
        return () => window.clearTimeout(timerId);
      }
      return;
    }

    setCarouselRevealed(false);
    let rafId = 0;
    const baseDelay = isDesktop ? 920 : 940;

    const timerId = window.setTimeout(() => {
      if (!isDesktop && priceBarRef.current) {
        // Start from exact resting Y (delta = 0 on frame 0) and smoothly blend up
        // to the dock clearance over the single 1020ms reveal.
        const startBottom = priceBarRef.current.getBoundingClientRect().bottom;
        const endBottom = Math.min(startBottom, window.innerHeight - 81);
        const startTime = performance.now();
        const durationMs = 1020;

        const tick = (now: number) => {
          const el = priceBarRef.current;
          const t = Math.min(1, (now - startTime) / durationMs);
          const eased = 1 - (1 - t) * (1 - t) * (1 - t);
          const desiredBottom =
            startBottom + (endBottom - startBottom) * eased;
          if (el) {
            const delta = el.getBoundingClientRect().bottom - desiredBottom;
            if (Math.abs(delta) > 0.2) {
              window.scrollBy(0, delta);
            }
          }
          if (t < 1) {
            rafId = window.requestAnimationFrame(tick);
          }
        };

        rafId = window.requestAnimationFrame(tick);
      }

      setCarouselRevealed(true);
    }, baseDelay);

    return () => {
      window.clearTimeout(timerId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [complete, totalStepsCount, restoredCompleted, isDesktop, hydrated]);

  const scrollToSlide = (idx: number) => {
    const el = carouselRef.current;
    const slide = slideRefs.current[idx];
    if (!el || !slide) return;
    el.scrollTo({ left: slide.offsetLeft, behavior: getScrollBehavior() });
    setActiveSlide(idx);
  };

  const scrollByOneCard = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    const firstSlide = slideRefs.current[0];
    const stepPx = firstSlide ? firstSlide.offsetWidth + 16 : el.clientWidth / 2;
    el.scrollBy({ left: dir * stepPx, behavior: getScrollBehavior() });
  };

  const canDragCarousel = isDesktop ? totalStepsCount > 2 : totalStepsCount > 1;

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !canDragCarousel) return;
    const el = carouselRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      startX: e.pageX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    const el = carouselRef.current;
    if (!el) return;
    const dx = e.pageX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
    }
    if (drag.moved) {
      e.preventDefault();
      el.scrollLeft = drag.startScrollLeft - dx * 1.15;
    }
  };

  const endMouseDrag = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    syncCarouselState();
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 60);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleSelectOption = (
    stepIndex: number,
    key: StepKey,
    value: string
  ) => {
    const nextAnswers: Partial<QuizAnswers> = {
      ...answers,
      [key]: value as QuizSkinType & QuizGoal & QuizIntensity & QuizExtra,
    };
    const wasComplete = isComplete(answers);
    const willBeComplete = isComplete(nextAnswers);
    if (wasComplete && willBeComplete) {
      setRestoredCompleted(true);
    } else if (!wasComplete && willBeComplete) {
      setRestoredCompleted(false);
    }
    setAnswers(nextAnswers);
    if (willBeComplete) {
      writeSessionAnswers(nextAnswers);
    }

    const nextIndex = stepIndex + 1;
    if (
      !willBeComplete &&
      nextIndex < STEP_LIST.length &&
      !nextAnswers[STEP_LIST[nextIndex].key]
    ) {
      setOpenStep(nextIndex);
      return;
    }

    setOpenStep(null);
  };

  const handleReset = () => {
    if (mobileResetting) return;
    setShowSaveAuthPrompt(false);

    const commitReset = () => {
      setMobileResetting(false);
      setRestoredCompleted(false);
      setAnswers({});
      writeSessionAnswers({});
      setOpenStep(0);
    };

    if (!isDesktop && complete) {
      setMobileResetting(true);
      if (typeof window !== "undefined" && window.scrollY > 4) {
        window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      }
      window.setTimeout(commitReset, 380);
      return;
    }

    if (typeof window !== "undefined" && window.scrollY > 40) {
      window.scrollTo({ top: 0, behavior: getScrollBehavior() });
    }
    commitReset();
  };

  const handleSaveAction = () => {
    if (!complete) return;
    if (!user) {
      setShowSaveAuthPrompt((prev) => {
        const next = !prev;
        if (next && !isDesktop) {
          window.setTimeout(() => {
            const el = priceBarRef.current;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            const dockClearance = 81;
            const overflow = rect.bottom - (window.innerHeight - dockClearance);
            if (overflow > 4) {
              window.scrollBy({ top: overflow, behavior: getScrollBehavior() });
            }
          }, 80);
        }
        return next;
      });
      return;
    }
    setShowSaveAuthPrompt(false);
    saveQuizResult(answers);
  };

  if (!hydrated) {
    return <div className="min-h-[120dvh] w-full" aria-hidden="true" />;
  }

  return (
    <div className="w-full @container">
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-0">
        {/* LEFT COLUMN (z-20 opaque bg-parchment cover so right drawer emerges from behind it and never overlaps it on Reset) */}
        <motion.div
          key="quiz-left-column"
          initial={
            restoredCompleted && isDesktop
              ? { opacity: 0, x: 36 }
              : false
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className={`relative z-20 w-full shrink-0 bg-parchment ${
            widthTransitionReady
              ? "xl:transition-[width] xl:duration-[900ms] xl:ease-[var(--ease-out)]"
              : ""
          } ${
            complete
              ? "xl:sticky xl:top-28 xl:w-[32%] 2xl:w-[440px]"
              : "w-full xl:w-full"
          }`}
        >
          {/* Progress & Reset bar */}
          <div className="mb-2">
            <motion.div
              initial={!restoredCompleted ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18, ease: LUXURY_EASE }}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sb-label font-semibold tracking-[0.12em] text-ink/80 uppercase"
            >
              <span>
                {complete
                  ? lang === "uk"
                    ? "Ваші параметри"
                    : "Your Parameters"
                  : lang === "uk"
                    ? `Крок ${visibleStepCount} з ${STEP_LIST.length}`
                    : `Step ${visibleStepCount} of ${STEP_LIST.length}`}
              </span>

              <div className="flex items-center gap-3 sm:gap-4">
                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 sb-label font-semibold tracking-[0.1em] text-ink/80 uppercase transition-colors hover:text-ink"
                  >
                    <RotateCcw className="h-4 w-4 sm:h-4.5 sm:w-4.5" strokeWidth={1.9} />
                    <span>{lang === "uk" ? "Скинути" : "Reset"}</span>
                  </button>
                )}
                <span className="font-bold tabular-nums text-accent">
                  {Math.round(progressPct)}%
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={!restoredCompleted ? { scaleX: 0 } : false}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.72, delay: 0.2, ease: LUXURY_EASE }}
              className="mt-2.5 h-[2px] w-full origin-left overflow-hidden rounded-none bg-line"
            >
              <motion.div
                className="h-full rounded-none bg-accent"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.45, ease: LUXURY_EASE }}
              />
            </motion.div>
          </div>

          {/* Sequential Vertical Accordion (01 -> 02 -> 03 -> 04) */}
          <motion.div
            initial={!restoredCompleted ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22, ease: LUXURY_EASE }}
            className="divide-y divide-line bg-parchment"
          >
            <AnimatePresence initial={false}>
              {visibleSteps.map((step, index) => {
                const selectedVal = answers[step.key];
                const selectedOption = step.options.find(
                  (o) => o.value === selectedVal
                );
                const isOpen = openStep === index;

                return (
                  <motion.div
                    key={step.key}
                    initial={{ opacity: 0, height: 0, y: -8 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    transition={{ duration: 0.5, ease: SILK_ROLL_EASE }}
                    className="overflow-hidden bg-parchment"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenStep(isOpen ? null : index)}
                      aria-expanded={isOpen}
                      className={`group flex w-full items-center justify-between gap-3 text-left transition-colors hover:bg-paper/45 ${
                        complete ? "py-4 sm:px-1.5" : "py-5 sm:px-2"
                      }`}
                    >
                      <div className="flex min-w-0 items-baseline gap-3 sm:gap-4">
                        <span
                          className={`shrink-0 font-display sb-lead font-bold tracking-[0.12em] tabular-nums ${
                            selectedOption || isOpen
                              ? "text-accent"
                              : "text-ink/55"
                          }`}
                        >
                          {step.number}
                        </span>

                        <div className="min-w-0">
                          <p
                            className={`font-display leading-snug font-semibold tracking-[-0.01em] ${
                              complete
                                ? "text-(length:--sb-font-lead)"
                                : "text-(length:--sb-font-card-title)"
                            } ${isOpen ? "text-ink" : "text-ink-soft"}`}
                          >
                            {step.question[lang]}
                          </p>
                          {selectedOption && !isOpen && (
                            <p
                              className={`mt-1 sb-lead font-semibold text-accent ${
                                complete ? "block" : "sm:hidden"
                              }`}
                            >
                              {selectedOption.label[lang]}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {selectedOption && !complete && (
                          <span className="hidden bg-accent-soft px-3.5 py-1.5 sb-label font-semibold tracking-[0.06em] text-ink uppercase sm:inline-block">
                            {selectedOption.label[lang]}
                          </span>
                        )}
                        <ChevronDown
                          className={`h-5 w-5 text-ink/70 transition-transform duration-[var(--motion-medium)] ease-[var(--ease-out)] group-hover:text-ink ${
                            isOpen ? "rotate-180 text-ink" : "rotate-0"
                          }`}
                          strokeWidth={1.9}
                        />
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key={`panel-${step.key}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.46, ease: SILK_ROLL_EASE }}
                          className="overflow-hidden"
                        >
                          <div
                            className={`grid gap-2.5 pb-5 pt-1 ${
                              complete
                                ? "grid-cols-1"
                                : `sm:gap-3.5 ${step.colsClass}`
                            }`}
                          >
                            {step.options.map((opt, optIdx) => {
                              const selected = selectedVal === opt.value;
                              const shouldStaggerEntry =
                                index === 0 &&
                                !restoredCompleted &&
                                answeredCount === 0;
                              return (
                                <motion.button
                                  key={opt.value}
                                  type="button"
                                  initial={
                                    shouldStaggerEntry
                                      ? { opacity: 0, y: 12 }
                                      : false
                                  }
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    duration: 0.52,
                                    delay: shouldStaggerEntry
                                      ? 0.26 + optIdx * 0.055
                                      : 0,
                                    ease: LUXURY_EASE,
                                  }}
                                  onClick={() =>
                                    handleSelectOption(
                                      index,
                                      step.key,
                                      opt.value
                                    )
                                  }
                                  className={`btn-tactile group/opt relative flex flex-col items-start overflow-hidden border-l-2 text-left transition-colors duration-[var(--motion-medium)] ${
                                    complete ? "p-4.5 sm:p-5" : "px-5 py-4 sm:px-6 sm:py-4.5"
                                  } ${
                                    selected
                                      ? "border-ink bg-ink text-pearl hover:border-aqua hover:text-ink"
                                      : "border-line-strong bg-parchment text-ink hover:border-aqua hover:text-ink"
                                  }`}
                                >
                                  {/* Left-to-right glacial aqua hover sweep (retracts right-to-left on leave) */}
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 z-0 origin-left scale-x-0 bg-aqua transition-transform duration-[380ms] ease-[var(--ease-out)] group-hover/opt:scale-x-100"
                                  />
                                  <span
                                    className={`relative z-10 font-display leading-snug font-semibold transition-colors duration-[var(--motion-medium)] ${
                                      complete
                                        ? "text-(length:--sb-font-card-title)"
                                        : "text-(length:--sb-font-subsection-title)"
                                    }`}
                                  >
                                    {opt.label[lang]}
                                  </span>
                                  <span
                                    className={`relative z-10 mt-2 leading-snug transition-colors duration-[var(--motion-medium)] ${
                                      complete
                                        ? "text-(length:--sb-font-body)"
                                        : "text-(length:--sb-font-lead)"
                                    } ${
                                      selected
                                        ? "text-pearl/95 group-hover/opt:text-ink/90"
                                        : "text-ink-soft group-hover/opt:text-ink/90"
                                    }`}
                                  >
                                    {opt.hint[lang]}
                                  </span>
                                </motion.button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>

          {/* Desktop Carousel Controls — glides smoothly out from under step 04, right-aligned */}
          {complete && recommendation && totalStepsCount > 2 && (
            <div
              className={`hidden lg:grid transition-[grid-template-rows,opacity] duration-[950ms] ease-[var(--ease-out)] ${
                carouselRevealed
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="min-h-0 overflow-hidden">
                <div
                  className={`flex flex-col items-end pt-10 transition-transform duration-[950ms] ease-[var(--ease-out)] ${
                    carouselRevealed ? "translate-y-0" : "-translate-y-5"
                  }`}
                >
                  <p className="mb-2 text-(length:--sb-font-micro) font-semibold tracking-[0.18em] text-muted uppercase">
                    {lang === "uk" ? "Переглянути засоби" : "Browse formulas"}
                  </p>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => scrollByOneCard(-1)}
                      disabled={!canScrollPrev}
                      aria-label={
                        lang === "uk" ? "Попередня картка" : "Previous card"
                      }
                      className="flex h-8 w-8 items-center justify-center text-ink/75 transition-colors hover:text-accent disabled:cursor-default disabled:opacity-20 disabled:hover:text-ink/75"
                    >
                      <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
                    </button>

                    <div
                      className="flex items-center gap-2"
                      aria-label={lang === "uk" ? "Прогрес каруселі" : "Carousel progress"}
                    >
                      {Array.from({ length: desktopPageCount }, (_, idx) => {
                        const isActive = idx === activeSlide;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => scrollToSlide(idx)}
                            aria-label={`Position ${idx + 1} of ${desktopPageCount}`}
                            aria-current={isActive ? "true" : undefined}
                            className="flex h-6 items-center justify-center px-0.5"
                          >
                            <span
                              className={`block h-[2.5px] rounded-none transition-all duration-[var(--motion-medium)] ${
                                isActive
                                  ? "w-10 bg-accent"
                                  : "w-5 bg-ink/20 hover:bg-ink/45"
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => scrollByOneCard(1)}
                      disabled={!canScrollNext}
                      aria-label={
                        lang === "uk" ? "Наступна картка" : "Next card"
                      }
                      className="flex h-8 w-8 items-center justify-center text-ink/75 transition-colors hover:text-accent disabled:cursor-default disabled:opacity-20 disabled:hover:text-ink/75"
                    >
                      <ArrowRight className="h-5 w-5" strokeWidth={1.75} />
                    </button>
                  </div>
                  <p className="mt-1.5 sb-meta text-muted">
                    {lang === "uk"
                      ? "Або потягніть картки мишею"
                      : "Or drag cards with your mouse"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* RIGHT 2/3 DRAWER (z-10, clipped at left column's right edge) — rigid 66cqw monolith slides LEFT-TO-RIGHT out from behind the left column */}
        <AnimatePresence>
          {complete && recommendation && (
            <motion.div
              ref={resultRef}
              key="quiz-protocol-slot"
              initial={
                isDesktop
                  ? { opacity: 1 }
                  : restoredCompleted
                    ? { opacity: 0, y: 0 }
                    : { opacity: 0, y: 64 }
              }
              animate={
                !isDesktop && mobileResetting
                  ? { opacity: 0, y: 48 }
                  : { opacity: 1, y: 0 }
              }
              exit={
                isDesktop
                  ? {
                      opacity: 0,
                      transition: { duration: 0.48, ease: LUXURY_EASE },
                    }
                  : {
                      opacity: 0,
                      transition: { duration: 0.15 },
                    }
              }
              transition={{
                duration: !isDesktop && mobileResetting
                  ? 0.36
                  : restoredCompleted
                    ? 0.42
                    : isDesktop
                      ? 0.72
                      : 0.92,
                delay:
                  isDesktop || restoredCompleted || mobileResetting ? 0 : 0.1,
                ease: isDesktop ? LUXURY_EASE : SILK_ROLL_EASE,
              }}
              className="relative z-10 w-full min-w-0 xl:flex-1 xl:overflow-hidden xl:pl-10"
            >
              <motion.div
                initial={
                  isDesktop
                    ? restoredCompleted
                      ? { x: -36, opacity: 0 }
                      : { x: "-100%", opacity: 1 }
                    : { x: 0, opacity: 1 }
                }
                animate={{ x: 0, opacity: 1 }}
                exit={
                  isDesktop
                    ? {
                        x: 56,
                        opacity: 0,
                        transition: { duration: 0.48, ease: LUXURY_EASE },
                      }
                    : { opacity: 0 }
                }
                transition={{
                  duration: restoredCompleted ? 0.65 : 0.95,
                  ease: LUXURY_EASE,
                }}
                className="w-full xl:w-[calc(68cqw-2.5rem)] 2xl:w-full"
              >
              {/* 1. TOP DARK HALF */}
              <div className="rounded-none border border-ink bg-ink p-4 text-pearl sm:px-6 sm:py-4 lg:px-6 lg:py-3.5">
                {(() => {
                  const { dynamicTitle } = splitProtocolTitle(
                    recommendation.title[lang],
                    lang
                  );

                  return (
                    <>
                      <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-start xl:gap-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-none bg-aqua px-2.5 py-1 text-(length:--sb-font-micro) font-bold tracking-[0.14em] text-ink uppercase">
                            <Sparkles className="h-3 w-3 shrink-0" strokeWidth={1.8} />
                            {lang === "uk"
                              ? "Персональний догляд"
                              : "Personal Care"}
                          </span>

                          <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex shrink-0 items-center gap-1.5 text-(length:--sb-font-micro) font-semibold tracking-[0.13em] text-pearl/75 uppercase transition-colors hover:text-aqua xl:hidden"
                          >
                            <RotateCcw className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" strokeWidth={1.7} />
                            <span>
                              {lang === "uk" ? "Пройти заново" : "Retake Quiz"}
                            </span>
                          </button>
                        </div>

                        <h2 className="flex flex-wrap items-baseline gap-x-2 sb-card-title font-bold tracking-[-0.01em] uppercase lg:text-left">
                          <span className="relative inline-block overflow-hidden align-bottom">
                            <AnimatePresence initial={false}>
                              <motion.span
                                key={dynamicTitle}
                                initial={{ y: "100%", opacity: 0.25 }}
                                animate={{ y: "0%", opacity: 1 }}
                                exit={{
                                  y: "-100%",
                                  opacity: 0.25,
                                  position: "absolute",
                                  top: 0,
                                  left: 0,
                                }}
                                transition={{
                                  duration: 0.62,
                                  ease: SILK_ROLL_EASE,
                                }}
                                className="inline-block"
                              >
                                {dynamicTitle}
                              </motion.span>
                            </AnimatePresence>
                          </span>
                        </h2>
                      </div>

                      <div className="relative mt-1.5 overflow-hidden lg:mt-2">
                        <AnimatePresence initial={false}>
                          <motion.p
                            key={recommendation.summary[lang]}
                            initial={{ y: "100%", opacity: 0.25 }}
                            animate={{ y: "0%", opacity: 1 }}
                            exit={{
                              y: "-100%",
                              opacity: 0.25,
                              position: "absolute",
                              top: 0,
                              left: 0,
                              right: 0,
                            }}
                            transition={{ duration: 0.62, ease: SILK_ROLL_EASE }}
                            className="text-(length:--sb-font-label) leading-relaxed text-pearl/80 sm:text-(length:--sb-font-body)"
                          >
                            {recommendation.summary[lang]}
                          </motion.p>
                        </AnimatePresence>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* 2. UNIFIED EDITORIAL PRODUCT CARD CAROUSEL — stable container key so only changed product slots animate */}
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-[950ms] ease-[cubic-bezier(0.62,0,0.22,1)] ${
                  carouselRevealed
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="pt-2.5 pb-1.5 sm:py-5 lg:pt-3.5 lg:pb-5">
                    <div
                      ref={carouselRef}
                      onScroll={syncCarouselState}
                      onMouseDown={handleMouseDown}
                      onMouseMove={handleMouseMove}
                      onMouseUp={endMouseDrag}
                      onMouseLeave={endMouseDrag}
                      onClickCapture={handleClickCapture}
                      className={`no-scrollbar flex gap-3 overflow-x-auto md:gap-4 ${
                        isDragging
                          ? "cursor-grabbing select-none"
                          : canDragCarousel
                            ? "cursor-grab snap-x snap-mandatory scroll-smooth"
                            : "snap-x snap-mandatory scroll-smooth"
                      }`}
                    >
                      {recommendation.steps.map((item, idx) => {
                        const slotDetail = item.slot[lang]
                          .split("·")[1]
                          ?.trim();
                        return (
                          <div
                            key={`slot-${idx}`}
                            ref={(node) => {
                              slideRefs.current[idx] = node;
                            }}
                            className="w-[82%] shrink-0 snap-start sm:w-[66%] md:w-[calc(50%-8px)]"
                          >
                            {/* Stationary step header pinned above the rolling card viewport */}
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-(length:--sb-font-micro) font-semibold tracking-[0.16em] uppercase sm:mb-2 lg:mb-1.5 lg:text-(length:--sb-font-lead) lg:leading-none lg:tracking-[0.1em]">
                              <span className="text-accent">
                                {lang === "uk"
                                  ? `Крок 0${idx + 1}`
                                  : `Step 0${idx + 1}`}
                              </span>
                              {slotDetail && (
                                <span className="truncate font-medium text-muted">
                                  {slotDetail}
                                </span>
                              )}
                            </div>

                            {/* Masked card drum viewport — only the product card rolls vertically */}
                            <div className="relative overflow-hidden">
                              <AnimatePresence initial={false}>
                                <motion.div
                                  key={item.product.id}
                                  initial={{ y: "calc(100% + 20px)", opacity: 0.35 }}
                                  animate={{ y: "0%", opacity: 1 }}
                                  exit={{
                                    y: "calc(-100% - 20px)",
                                    opacity: 0.35,
                                    position: "absolute",
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                  }}
                                  transition={{
                                    duration: 0.78,
                                    ease: SILK_ROLL_EASE,
                                  }}
                                >
                                  <ProductCard
                                    product={item.product}
                                    layout="editorial"
                                    density="compact"
                                    showTypeAtRest
                                    wholeCardLink
                                    heightClassName="aspect-[10/11] md:aspect-[4/4.4]"
                                  />
                                </motion.div>
                              </AnimatePresence>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Mobile/tablet dash indicator (compact half-height) */}
                    {recommendation.steps.length > 1 && (
                      <div
                        className="mt-1 flex items-center justify-center gap-1 lg:hidden"
                        aria-label={lang === "uk" ? "Прогрес засобів протоколу" : "Protocol products progress"}
                      >
                        {recommendation.steps.map((item, idx) => {
                          const isActive = idx === activeSlide;
                          return (
                            <button
                              key={item.product.id}
                              type="button"
                              onClick={() => scrollToSlide(idx)}
                              aria-label={
                                lang === "uk"
                                  ? `Слайд ${idx + 1} з ${recommendation.steps.length}`
                                  : `Slide ${idx + 1} of ${recommendation.steps.length}`
                              }
                              aria-current={isActive ? "true" : undefined}
                              className="flex h-6 min-w-6 items-center justify-center"
                            >
                              <span
                                className={`block h-[2.5px] rounded-none transition-all duration-[var(--motion-medium)] ${
                                  isActive
                                    ? "w-7 bg-accent"
                                    : "w-2 bg-ink/20 hover:bg-ink/40"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. BOTTOM DARK HALF */}
              <div
                ref={priceBarRef}
                className="rounded-none border border-ink border-t-pearl/15 bg-ink px-4 py-2.5 text-pearl sm:px-6 sm:py-3.5"
              >
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <div className="w-full sm:w-auto sm:flex-1">
                    <div className="flex w-full items-center justify-between gap-4">
                      <div className="relative overflow-hidden">
                        <AnimatePresence initial={false}>
                          <motion.div
                            key={`${recommendation.steps.length}-${recommendation.bundlePrice}`}
                            initial={{ y: "100%", opacity: 0.25 }}
                            animate={{ y: "0%", opacity: 1 }}
                            exit={{
                              y: "-100%",
                              opacity: 0.25,
                              position: "absolute",
                              top: 0,
                              left: 0,
                              right: 0,
                            }}
                            transition={{ duration: 0.58, ease: SILK_ROLL_EASE }}
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-display text-(length:--sb-font-subsection-title) leading-none font-bold tabular-nums text-pearl">
                                <Price
                                  value={recommendation.bundlePrice}
                                  lang={lang}
                                />
                              </span>
                              <span className="text-(length:--sb-font-body) leading-none tabular-nums text-pearl/50 line-through sm:text-(length:--sb-font-lead)">
                                <Price
                                  value={recommendation.totalPrice}
                                  lang={lang}
                                />
                              </span>
                              <span className="bg-aqua/18 px-2 py-0.5 sb-label font-bold tracking-[0.08em] text-aqua tabular-nums">
                                −10%
                              </span>
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      </div>

                      {/* Large borderless Save bookmark flag on mobile */}
                      <button
                        type="button"
                        onClick={handleSaveAction}
                        aria-label={
                          lang === "uk" ? "Зберегти ритуал" : "Save ritual"
                        }
                        title={
                          lang === "uk" ? "Зберегти ритуал" : "Save ritual"
                        }
                        className={`btn-tactile flex h-12 w-12 shrink-0 items-center justify-center transition-colors sm:hidden ${
                          showSaveAuthPrompt
                            ? "text-aqua"
                            : "text-pearl/85 hover:text-aqua"
                        }`}
                      >
                        <BookmarkCheck className="h-8 w-8" strokeWidth={1.5} />
                      </button>
                    </div>

                    {/* Inline prompt with underlined aqua link when guest clicks Save */}
                    <AnimatePresence>
                      {showSaveAuthPrompt && !user && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.24, ease: LUXURY_EASE }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 flex items-center justify-between gap-3 border-t border-pearl/15 pt-3 sb-body text-pearl/90">
                            <p className="leading-snug">
                              {lang === "uk" ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowSaveAuthPrompt(false);
                                      openOverlay("account");
                                    }}
                                    className="font-semibold text-aqua underline underline-offset-4 transition-colors hover:text-pearl"
                                  >
                                    Увійдіть в акаунт
                                  </button>
                                  , щоб зберегти ритуал.
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowSaveAuthPrompt(false);
                                      openOverlay("account");
                                    }}
                                    className="font-semibold text-aqua underline underline-offset-4 transition-colors hover:text-pearl"
                                  >
                                    Sign in
                                  </button>{" "}
                                  to save your ritual to your account.
                                </>
                              )}
                            </p>
                            <button
                              type="button"
                              onClick={() => setShowSaveAuthPrompt(false)}
                              aria-label={lang === "uk" ? "Закрити" : "Close"}
                              className="shrink-0 p-1 text-pearl/60 transition-colors hover:text-pearl"
                            >
                              <X className="h-4 w-4" strokeWidth={1.8} />
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="flex w-full items-stretch gap-2.5 sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        addMultipleProductsToCart(
                          recommendation.steps.map((s) => s.product.id),
                          lang === "uk"
                            ? "Увесь персональний ритуал додано в кошик!"
                            : "Your complete ritual has been added to bag!"
                        );
                        openOverlay("cart");
                      }}
                      className="btn-tactile inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 bg-aqua px-6 py-3 sb-label font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:bg-pearl sm:min-h-[48px] sm:flex-none sm:py-3.5"
                    >
                      <BoutiqueBagIcon className="h-4 w-4" strokeWidth={1.8} />
                      <span>
                        {lang === "uk"
                          ? "Додати весь ритуал"
                          : "Add Full Ritual"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveAction}
                      className={`btn-tactile hidden min-h-[48px] items-center justify-center gap-2 border px-5 py-3.5 sb-label font-bold tracking-[0.14em] uppercase transition-colors sm:inline-flex ${
                        showSaveAuthPrompt
                          ? "border-aqua text-aqua"
                          : "border-pearl/30 text-pearl hover:border-aqua hover:text-aqua"
                      }`}
                    >
                      <BookmarkCheck className="h-4 w-4" strokeWidth={1.8} />
                      <span>{lang === "uk" ? "Зберегти" : "Save"}</span>
                    </button>
                  </div>
                </div>
              </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
