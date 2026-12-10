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
      className="min-h-[100dvh] bg-parchment pt-[124px] pb-36 lg:min-h-[calc(100dvh-176px)] lg:pt-[148px] lg:pb-16"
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
          <span className="hidden text-[11px] font-medium tracking-[0.18em] text-muted uppercase tabular-nums sm:inline">
            {lang === "uk" ? "04 ПАРАМЕТРИ · ЛЬВІВ" : "04 PARAMETERS · LVIV"}
          </span>
        </motion.div>
        <MastheadRule delay={0.04} />

        {/* Monumental Display Headline + Description */}
        <div className="mt-7 grid gap-6 pb-8 sm:mt-9 sm:pb-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h1 className="font-display text-3xl leading-[1.04] font-bold tracking-[-0.025em] text-ink uppercase sm:text-5xl lg:col-span-7 lg:text-[3.75rem] xl:text-[4.25rem]">
            <CurtainReveal delay={0.08}>
              {lang === "uk"
                ? "Персональний Skin Ritual"
                : "Personal Skin Ritual"}
            </CurtainReveal>
          </h1>

          <motion.p
            initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
            animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.18, ease: LUXURY_EASE }}
            className="text-sm leading-relaxed text-ink-soft/80 sm:text-base lg:col-span-5 lg:text-[17px]"
          >
            {lang === "uk"
              ? "Чотири точні параметри шкіри — і ми зберемо узгоджену формулу догляду Sophie Bilynska без зайвих кроків."
              : "Four precise skin parameters to compose a calibrated Sophie Bilynska routine with zero guesswork."}
          </motion.p>
        </div>
        <MastheadRule delay={0.14} />

        <div className="mt-8 sm:mt-10">
          <RitualQuizWidget />
        </div>
      </div>
    </section>
  );
}
