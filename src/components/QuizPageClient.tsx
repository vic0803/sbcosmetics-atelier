"use client";

import { motion } from "motion/react";
import {
  CurtainReveal,
  LUXURY_EASE,
  MastheadRule,
} from "@/components/MotionPrimitives";
import { RitualQuizWidget } from "@/components/RitualQuizWidget";
import { useStore } from "@/context/StoreContext";

export function QuizPageClient() {
  const { lang } = useStore();

  return (
    <section
      data-header-theme="parchment"
      className="min-h-[100dvh] bg-parchment pt-[124px] pb-44 lg:min-h-[calc(100dvh-176px)] lg:pt-[148px] lg:pb-16"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Top Editorial Masthead Strip */}
        <motion.div
          initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
          animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
          transition={{ duration: 0.85, ease: LUXURY_EASE }}
          className="flex items-center justify-between gap-4 pb-4"
        >
          <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
            <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
            <span>
              {lang === "uk"
                ? "Ательє-консультація · Skin Ritual"
                : "Atelier Consultation · Skin Ritual"}
            </span>
          </p>
          <span className="hidden text-xs font-medium tracking-[0.18em] text-muted uppercase tabular-nums sm:inline">
            {lang === "uk" ? "04 ПАРАМЕТРИ · ЛЬВІВ" : "04 PARAMETERS · LVIV"}
          </span>
        </motion.div>
        <MastheadRule delay={0.04} />

        {/* Compact Single-Line Display Headline + Subtitle underneath (matching Catalog masthead) */}
        <div className="mt-4 pb-2 sm:mt-5 sm:pb-3">
          <h1 className="font-display text-3xl leading-[1.04] font-bold tracking-[-0.025em] text-ink uppercase sm:text-5xl lg:whitespace-nowrap lg:text-[3.5rem] xl:text-[4rem]">
            <CurtainReveal delay={0.08}>
              {lang === "uk"
                ? "Персональний Skin Ritual"
                : "Personal Skin Ritual"}
            </CurtainReveal>
          </h1>

          <motion.p
            initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
            animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.16, ease: LUXURY_EASE }}
            className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft/80 sm:text-base"
          >
            {lang === "uk"
              ? "Чотири точні параметри шкіри — і ми зберемо узгоджену формулу догляду Sophie Bilynska без зайвих кроків."
              : "Four precise skin parameters to compose a calibrated Sophie Bilynska routine with zero guesswork."}
          </motion.p>
        </div>

        <div className="mt-6 sm:mt-7">
          <RitualQuizWidget />
        </div>
      </div>
    </section>
  );
}
