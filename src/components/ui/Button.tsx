"use client";

import { Loader2 } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  type ComponentType,
  forwardRef,
  type ReactNode,
} from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "accent"
  | "inverse"
  | "ghost"
  | "link"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg" | "xl";

export type IconComponent = ComponentType<{
  className?: string;
  strokeWidth?: number;
}>;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-pearl border border-ink hover:bg-[var(--sb-aqua-light)] hover:border-[var(--sb-aqua-light)] hover:text-ink",
  secondary:
    "bg-transparent text-ink border border-[var(--sb-border-control)] hover:border-ink hover:bg-ink hover:text-pearl",
  accent:
    "bg-[var(--sb-aqua-light)] text-ink border border-[var(--sb-aqua-light)] hover:bg-ink hover:border-ink hover:text-pearl",
  inverse:
    "bg-surface text-ink border border-surface hover:bg-[var(--sb-aqua-light)] hover:border-[var(--sb-aqua-light)] hover:text-ink",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-ink/6 hover:text-ink",
  link:
    "bg-transparent text-ink border-0 px-0 min-h-0 hover:text-accent",
  danger:
    "bg-[var(--sb-danger)] text-pearl border border-[var(--sb-danger)] hover:bg-[var(--sb-danger-hover)] hover:border-[var(--sb-danger-hover)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-4 py-2 gap-2",
  md: "min-h-[48px] px-5 py-2.5 gap-2.5",
  lg: "min-h-[52px] lg:min-h-[54px] px-6 py-3 lg:px-7 gap-2.5",
  xl: "min-h-[56px] lg:min-h-[60px] px-7 py-3.5 lg:px-9 gap-3",
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-4 w-4",
  md: "h-4 w-4",
  lg: "h-[18px] w-[18px]",
  xl: "h-5 w-5",
};

export function getButtonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}): string {
  const isLink = variant === "link";
  const base = isLink
    ? "group inline-flex items-center justify-center gap-2 sb-button-text font-bold tracking-[0.13em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] disabled:pointer-events-none disabled:opacity-45"
    : "btn-tactile group inline-flex items-center justify-center sb-button-text font-bold tracking-[0.13em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] disabled:pointer-events-none disabled:opacity-45";

  return [
    base,
    VARIANT_CLASSES[variant],
    isLink ? "py-1.5" : SIZE_CLASSES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function getButtonIconClass(size: ButtonSize = "md"): string {
  return `${ICON_SIZE_CLASSES[size]} shrink-0`;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconLeft?: IconComponent;
  iconRight?: IconComponent;
  iconStrokeWidth?: number;
  loading?: boolean;
  fullWidth?: boolean;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      iconLeft: IconLeft,
      iconRight: IconRight,
      iconStrokeWidth = 1.85,
      loading = false,
      disabled = false,
      fullWidth = false,
      type = "button",
      className = "",
      onClick,
      children,
      ...rest
    },
    ref
  ) {
    const isDisabled = disabled || loading;
    const iconCls = getButtonIconClass(size);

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
        className={getButtonClasses({ variant, size, fullWidth, className })}
        {...rest}
      >
        {loading ? (
          <Loader2
            className={`${iconCls} animate-spin`}
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : IconLeft ? (
          <IconLeft
            className={iconCls}
            strokeWidth={iconStrokeWidth}
            aria-hidden="true"
          />
        ) : null}

        {children ? (
          <span
            className={
              variant === "link"
                ? "border-b border-current/35 pb-0.5 transition-colors group-hover:border-accent"
                : undefined
            }
          >
            {children}
          </span>
        ) : null}

        {!loading && IconRight ? (
          <IconRight
            className={`${iconCls} transition-transform duration-[var(--motion-fast)] ease-[var(--ease-out)] group-hover:translate-x-0.5`}
            strokeWidth={iconStrokeWidth}
            aria-hidden="true"
          />
        ) : null}
      </button>
    );
  }
);
