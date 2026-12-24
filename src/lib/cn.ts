import { extendTailwindMerge } from "tailwind-merge";

/**
 * Semantic typography roles from `src/styles/typography.css`.
 * Registered as one class group so a caller's `sb-label` replaces a
 * primitive's internal `sb-button-text` instead of both being emitted
 * (they live in the same `@layer components`, where source order would win).
 */
const SB_TYPE_ROLES = [
  "page-title",
  "section-title",
  "section-title-large",
  "section-title-compact",
  "subsection-title",
  "card-title",
  "lead",
  "body",
  "body-secondary",
  "label",
  "meta",
  "micro",
  "eyebrow",
  "button-text",
  "product-price",
] as const;

const SB_SECTION_RHYTHM = [
  "section-compact",
  "section-standard",
  "section-editorial",
] as const;

const twMerge = extendTailwindMerge<"sb-type" | "sb-section">({
  extend: {
    conflictingClassGroups: {
      "sb-type": ["font-size"],
      "font-size": ["sb-type"],
    },
    classGroups: {
      "sb-type": [{ sb: [...SB_TYPE_ROLES] }],
      "sb-section": [{ sb: [...SB_SECTION_RHYTHM] }],
    },
  },
});

type ClassValue = string | false | null | undefined;

/**
 * Join class names and resolve Tailwind conflicts so that later classes win
 * (e.g. a caller's `hidden lg:flex` overrides a primitive's `inline-flex`,
 * `rounded-full` overrides the default radius).
 */
export function cn(...classes: ClassValue[]): string {
  return twMerge(classes.filter(Boolean).join(" "));
}
