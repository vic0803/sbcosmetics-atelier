"use client";

import { motion } from "motion/react";
import { CurtainReveal, LUXURY_EASE } from "@/components/MotionPrimitives";
import { RitualQuizWidget } from "@/components/RitualQuizWidget";
import { useStore } from "@/context/StoreContext";

export function QuizPageClient() {
  const { lang } = useStore();

  return (
    <section
      data-header-theme="parchment"
      className="min-h-[100dvh] bg-parchment sb-page-top pb-32 lg:min-h-[calc(100dvh-176px)] lg:pb-16"
    >
      <div className="sb-container">
      <div className="mx-auto w-full max-w-[1480px]">
        {/* Compact Single-Line Display Headline + Subtitle underneath (matching Catalog masthead) */}
        <div>
          <h1 className="sb-page-title font-bold text-ink uppercase lg:whitespace-nowrap">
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
            className="mt-1.5 text-(length:--sb-font-body) leading-relaxed text-ink-soft/80 sm:text-(length:--sb-font-lead)"
          >
            {lang === "uk"
              ? "Чотири точні параметри шкіри — і ми зберемо узгоджену формулу догляду Sophie Bilynska без зайвих кроків."
              : "Four precise skin parameters to compose a calibrated Sophie Bilynska routine with zero guesswork."}
          </motion.p>
        </div>

        <div className="mt-3 sm:mt-4">
          <RitualQuizWidget />
        </div>
      </div>
      </div>
    </section>
  );
}
