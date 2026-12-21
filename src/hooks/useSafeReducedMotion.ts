import { useReducedMotion } from "motion/react";
import { useHydrated } from "./useHydrated";

/**
 * Hydration-safe `prefers-reduced-motion`.
 *
 * `useReducedMotion()` from motion returns `null` during SSR but `true` on the very first
 * client render, so components that branch on it (`reduced ? <static/> : <animated/>`) produce
 * different markup and React throws a hydration error for reduced-motion users.
 * This hook reports `false` until hydration has finished, then the real preference.
 */
export function useSafeReducedMotion(): boolean {
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  return hydrated && Boolean(reduced);
}
