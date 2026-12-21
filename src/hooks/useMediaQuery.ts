import { useCallback, useSyncExternalStore } from "react";

/**
 * Subscribes to a CSS media query.
 *
 * Returns `null` during SSR and the hydration render (the viewport is unknown on the server),
 * then the live `matches` value. Use `=== true` / `=== false` checks so server markup stays
 * identical to the first client render.
 */
export function useMediaQuery(query: string): boolean | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    [query]
  );
  return useSyncExternalStore<boolean | null>(
    subscribe,
    () => window.matchMedia(query).matches,
    () => null
  );
}

/** Tailwind `lg` breakpoint (1024px), the storefront's desktop switch. */
export const DESKTOP_QUERY = "(min-width: 1024px)";
