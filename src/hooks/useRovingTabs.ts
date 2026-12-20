"use client";

import { type KeyboardEvent, useCallback, useRef } from "react";

interface UseRovingTabsOptions<T extends string> {
  keys: readonly T[];
  activeKey: T;
  onSelect: (key: T) => void;
  idPrefix: string;
}

/**
 * WAI-ARIA roving tabindex controller for horizontal / vertical tablists.
 * Supports ArrowLeft / ArrowRight / Home / End, keeps exactly one tab at
 * tabIndex=0, auto-scrolls newly focused tabs into view, and generates
 * stable tab / tabpanel IDs for aria-controls and aria-labelledby.
 */
export function useRovingTabs<T extends string>({
  keys,
  activeKey,
  onSelect,
  idPrefix,
}: UseRovingTabsOptions<T>) {
  const tabRefs = useRef<Map<T, HTMLButtonElement | null>>(new Map());

  const registerTab = useCallback(
    (key: T) => (node: HTMLButtonElement | null) => {
      tabRefs.current.set(key, node);
    },
    []
  );

  const focusAndSelect = useCallback(
    (nextKey: T) => {
      onSelect(nextKey);
      const node = tabRefs.current.get(nextKey);
      if (node) {
        node.focus();
        node.scrollIntoView({
          behavior: "auto",
          inline: "nearest",
          block: "nearest",
        });
      }
    },
    [onSelect]
  );

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, currentKey: T) => {
      if (keys.length === 0) return;
      const idx = keys.indexOf(currentKey);
      if (idx === -1) return;

      let nextIdx: number | null = null;
      if (e.key === "ArrowRight") {
        nextIdx = (idx + 1) % keys.length;
      } else if (e.key === "ArrowLeft") {
        nextIdx = (idx - 1 + keys.length) % keys.length;
      } else if (e.key === "Home") {
        nextIdx = 0;
      } else if (e.key === "End") {
        nextIdx = keys.length - 1;
      }

      if (nextIdx !== null) {
        e.preventDefault();
        focusAndSelect(keys[nextIdx]);
      }
    },
    [focusAndSelect, keys]
  );

  const getTabProps = useCallback(
    (key: T) => {
      const selected = key === activeKey;
      return {
        ref: registerTab(key),
        id: `${idPrefix}-tab-${key}`,
        role: "tab" as const,
        "aria-selected": selected,
        "aria-controls": `${idPrefix}-panel`,
        tabIndex: selected ? 0 : -1,
        onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => onKeyDown(e, key),
      };
    },
    [activeKey, idPrefix, onKeyDown, registerTab]
  );

  const panelProps = {
    id: `${idPrefix}-panel`,
    role: "tabpanel" as const,
    "aria-labelledby": `${idPrefix}-tab-${activeKey}`,
  };

  return { getTabProps, panelProps };
}
