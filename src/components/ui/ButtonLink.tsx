"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import {
  type ButtonSize,
  type ButtonVariant,
  getButtonClasses,
  getButtonIconClass,
  type IconComponent,
} from "./Button";

export interface ButtonLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconLeft?: IconComponent;
  iconRight?: IconComponent;
  iconStrokeWidth?: number;
  fullWidth?: boolean;
  external?: boolean;
  prefetch?: boolean;
  children?: ReactNode;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  iconLeft: IconLeft,
  iconRight: IconRight,
  iconStrokeWidth = 1.85,
  fullWidth = false,
  external = false,
  prefetch,
  className = "",
  children,
  ...rest
}: ButtonLinkProps) {
  const classes = getButtonClasses({ variant, size, fullWidth, className });
  const iconCls = getButtonIconClass(size);

  const content = (
    <>
      {IconLeft ? (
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
      {IconRight ? (
        <IconRight
          className={`${iconCls} transition-transform duration-[var(--motion-fast)] ease-[var(--ease-out)] group-hover:translate-x-0.5`}
          strokeWidth={iconStrokeWidth}
          aria-hidden="true"
        />
      ) : null}
    </>
  );

  if (external || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return (
      <a
        href={href}
        target={external ? "_blank" : rest.target}
        rel={external ? "noreferrer" : rest.rel}
        className={classes}
        {...rest}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} prefetch={prefetch} className={classes} {...rest}>
      {content}
    </Link>
  );
}
