"use client";

import { Loader2 } from "lucide-react";
import { type ButtonHTMLAttributes, forwardRef, type ReactNode } from "react";
import type { IconComponent } from "./Button";

export type IconButtonVariant =
  | "ghost"
  | "subtle"
  | "outline"
  | "solid"
  | "accent"
  | "inverse";

export type IconButtonSize = "sm" | "md" | "lg" | "featured";

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-ink/6 hover:text-ink",
  subtle:
    "bg-surface-soft/80 text-ink border border-line hover:border-ink hover:bg-ink hover:text-pearl",
  outline:
    "bg-transparent text-ink border border-[var(--sb-border-control)] hover:border-ink hover:bg-ink hover:text-pearl",
  solid:
    "bg-ink text-pearl border border-ink hover:bg-[var(--sb-aqua-light)] hover:border-[var(--sb-aqua-light)] hover:text-ink",
  accent:
    "bg-[var(--sb-aqua-light)] text-ink border border-[var(--sb-aqua-light)] hover:bg-ink hover:border-ink hover:text-pearl",
  inverse:
    "bg-transparent text-[var(--sb-text-secondary)] border border-[var(--sb-control-border-dark)] hover:border-[var(--sb-aqua-light)] hover:text-[var(--sb-aqua-light)]",
};

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: "h-[40px] w-[40px]",
  md: "h-[44px] w-[44px]",
  lg: "h-[48px] w-[48px]",
  featured: "h-[52px] w-[52px]",
};

const ICON_CLASSES: Record<IconButtonSize, string> = {
  sm: "h-[16px] w-[16px]",
  md: "h-[20px] w-[20px]",
  lg: "h-[24px] w-[24px]",
  featured: "h-[26px] w-[26px]",
};

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  icon?: IconComponent;
  iconStrokeWidth?: number;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  loading?: boolean;
  children?: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      icon: Icon,
      iconStrokeWidth = 1.75,
      variant = "ghost",
      size = "md",
      loading = false,
      disabled = false,
      type = "button",
      className = "",
      onClick,
      children,
      ...rest
    },
    ref
  ) {
    const isDisabled = disabled || loading;
    const iconCls = `${ICON_CLASSES[size]} shrink-0`;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        onClick={(e) => {
          if (isDisabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
        className={[
          "btn-tactile inline-flex shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] disabled:pointer-events-none disabled:opacity-45",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      >
        {loading ? (
          <Loader2 className={`${iconCls} animate-spin`} strokeWidth={2} aria-hidden="true" />
        ) : Icon ? (
          <Icon className={iconCls} strokeWidth={iconStrokeWidth} aria-hidden="true" />
        ) : (
          children
        )}
      </button>
    );
  }
);
