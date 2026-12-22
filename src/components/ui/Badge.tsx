import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "hit"
  | "new"
  | "accent"
  | "comingSoon"
  | "preorder"
  | "unavailable"
  | "dark"
  | "subtle"
  | "outline"
  | "success"
  | "danger";

export type BadgeSize = "sm" | "md";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  hit: "border-l-2 border-[var(--sb-aqua-light)] bg-ink/92 text-[var(--sb-aqua-light)]",
  new: "border-l-2 border-[var(--sb-aqua-light)] bg-ink/92 text-pearl",
  accent: "bg-[var(--sb-aqua-light)] text-ink",
  comingSoon: "border-l-2 border-[var(--sb-text-secondary)] bg-ink/88 text-pearl",
  preorder: "border-l-2 border-[var(--sb-bronze)] bg-ink/92 text-[var(--sb-bronze-light)]",
  unavailable: "border border-[var(--sb-border-control)] bg-surface-soft text-ink-soft",
  dark: "bg-ink text-pearl",
  subtle: "bg-surface-soft text-ink-soft",
  outline: "border border-[var(--sb-border-control)] bg-transparent text-ink-soft",
  success: "border-l-2 border-sage bg-sage/12 text-sage",
  danger: "border-l-2 border-[var(--sb-danger)] bg-[var(--sb-danger-bg)] text-[var(--sb-danger-hover)]",
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "px-2.5 py-1 sb-micro tracking-[0.14em]",
  md: "px-3 py-1.5 sb-meta tracking-[0.14em]",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  children: ReactNode;
}

export function Badge({
  variant = "hit",
  size = "md",
  className = "",
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-(--sb-radius-badge) leading-none font-bold uppercase whitespace-nowrap",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
