import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/**
 * `false` during SSR and the hydration render, `true` afterwards.
 *
 * Replaces the `const [mounted, setMounted] = useState(false); useEffect(() => setMounted(true), [])`
 * pattern (portals, browser-only UI) without a cascading re-render or a hydration mismatch.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}
