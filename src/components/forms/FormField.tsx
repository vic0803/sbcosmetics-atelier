"use client";

import type { ReactNode } from "react";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  labelClassName?: string;
  children: (a11yProps: {
    id: string;
    required: boolean;
    "aria-invalid": boolean | undefined;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}

/**
 * Accessible form field wrapper that guarantees programmatic linkage between
 * <label htmlFor>, input aria-invalid, and error/hint via aria-describedby.
 */
export function FormField({
  id,
  label,
  error,
  hint,
  required = false,
  className = "",
  labelClassName = "mb-1.5 block sb-label font-semibold tracking-[0.09em] text-[var(--sb-text-secondary)] uppercase",
  children,
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint && !error ? hintId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <label htmlFor={id} className={labelClassName}>
        {label}
        {required ? " *" : ""}
      </label>

      {children({
        id,
        required,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy || undefined,
      })}

      {hint && !error && (
        <p id={hintId} className="mt-1.5 sb-meta text-muted">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 sb-body font-medium text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
