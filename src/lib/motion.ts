/**
 * Sophie Bilynska Cosmetics — Synchronized JS/TS Motion Tokens
 * Mirrors src/styles/motion.css (--motion-* and --ease-*) so Framer Motion
 * and rAF animations share one single timing system with CSS transitions.
 */

export const MOTION_DURATION_MS = {
  instant: 100,
  fast: 160,
  normal: 240,
  medium: 320,
  slow: 450,
  showcase: 520,
  cinematic: 800,
} as const;

export const MOTION_DURATION_SEC = {
  instant: 0.1,
  fast: 0.16,
  normal: 0.24,
  medium: 0.32,
  slow: 0.45,
  showcase: 0.52,
  cinematic: 0.8,
} as const;

export const MOTION_EASE = {
  standard: [0.4, 0, 0.2, 1] as const,
  out: [0.22, 1, 0.36, 1] as const,
  in: [0.4, 0, 1, 1] as const,
};

/** Returns "instant" when the user prefers reduced motion, otherwise "smooth". */
export function getScrollBehavior(): ScrollBehavior {
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return "instant";
  }
  return "smooth";
}
