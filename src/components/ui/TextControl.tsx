import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/cn";

type Appearance = "boxed" | "underline";

function controlClasses(appearance: Appearance, className?: string) {
  return cn(
    "min-w-0 w-full sb-body text-ink placeholder:text-[var(--sb-text-placeholder)] transition-colors duration-[var(--motion-fast)]",
    "border-[var(--sb-border-control)] hover:border-ink focus:border-[var(--sb-focus-ring)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]",
    "aria-invalid:border-danger aria-invalid:focus:border-danger disabled:cursor-not-allowed disabled:bg-paper",
    appearance === "boxed"
      ? "min-h-[46px] rounded-(--sb-radius-input) border bg-surface px-3.5 py-2.5"
      : "min-h-[52px] border-0 border-b bg-transparent px-0 py-3",
    className
  );
}

type TextInputProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
  type?: "text" | "email" | "tel" | "search" | "url" | "password" | "date";
  appearance?: Appearance;
};

export function TextInput({ appearance = "boxed", className, ...props }: TextInputProps) {
  return <input {...props} className={controlClasses(appearance, className)} />;
}

export function TextArea({ className, ...props }: ComponentPropsWithRef<"textarea">) {
  return <textarea {...props} className={controlClasses("boxed", cn("resize-y", className))} />;
}
