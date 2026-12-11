"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { LUXURY_EASE } from "./MotionPrimitives";

interface SlideSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  surface?: "default" | "parchment";
  width?: "default" | "wide" | "panel";
  closeOnBackdrop?: boolean;
  aboveMobileNav?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SlideSheet({
  open,
  onClose,
  title,
  subtitle,
  surface = "default",
  width = "default",
  closeOnBackdrop = true,
  aboveMobileNav = false,
  children,
  footer,
}: SlideSheetProps) {
  const [isDesktop, setIsDesktop] = useState(false);
  const titleId = useId();
  const dialogRef = useRef<HTMLElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Keyboard accessibility: Esc to close, Tab focus trap inside open dialog, and focus restore on close
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const focusTimer = window.setTimeout(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (!dialog.contains(document.activeElement)) {
        const firstFocusable =
          dialog.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
        (firstFocusable ?? dialog).focus();
      }
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !dialog.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [open, onClose]);

  const isParchment = surface === "parchment";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          {/* Backdrop */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.34, ease: LUXURY_EASE }}
            onClick={closeOnBackdrop ? onClose : undefined}
            className={`absolute inset-0 ${
              isParchment
                ? "bg-ink/45 backdrop-blur-[3px]"
                : "bg-ink/50 backdrop-blur-[4px]"
            }`}
          />

          {/* Mobile Bottom Sheet / Desktop Right Drawer */}
          <motion.aside
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={
              isDesktop ? { x: 56, opacity: 0 } : { y: 48, opacity: 0 }
            }
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={
              isDesktop ? { x: 44, opacity: 0 } : { y: 40, opacity: 0 }
            }
            transition={{ duration: 0.44, ease: LUXURY_EASE }}
            className={`fixed inset-x-0 flex flex-col rounded-none text-ink outline-none lg:inset-y-0 lg:left-auto lg:right-0 lg:bottom-0 lg:max-h-none lg:border-t-0 lg:border-b-0 ${
              aboveMobileNav
                ? "bottom-[calc(84px+env(safe-area-inset-bottom,0px))] max-h-[calc(100dvh-104px-env(safe-area-inset-bottom,0px))] border-b"
                : "bottom-0 max-h-[90dvh]"
            } ${
              width === "panel"
                ? "lg:w-[820px] xl:w-[880px]"
                : width === "wide"
                  ? "lg:w-[560px] xl:w-[600px]"
                  : "lg:w-[460px]"
            } ${
              isParchment
                ? "border-t border-parchment-line bg-parchment shadow-[0_0_40px_rgba(14,22,30,0.16)] lg:border-l"
                : "border-t border-line bg-surface shadow-2xl lg:border-l"
            }`}
          >
            {/* Mobile grab bar */}
            <div className="flex justify-center pt-3 lg:hidden" aria-hidden="true">
              <span
                className={`w-10 rounded-none ${
                  isParchment
                    ? "h-[2px] bg-parchment-line"
                    : "h-[3px] bg-line-strong"
                }`}
              />
            </div>

            {/* Header */}
            <div
              className={`flex items-center justify-between gap-4 border-b px-6 ${
                isParchment
                  ? "border-parchment-line py-5"
                  : "border-line py-4"
              }`}
            >
              <div>
                <h2
                  id={titleId}
                  className={`font-display text-ink uppercase ${
                    isParchment
                      ? "text-sm font-bold tracking-[0.16em]"
                      : "text-base font-semibold tracking-[0.14em]"
                  }`}
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs font-normal tracking-wide text-muted tabular-nums">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className={
                  isParchment
                    ? "-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-none text-ink/70 transition-colors hover:text-ink"
                    : "btn-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-line bg-surface-soft text-ink hover:border-ink hover:bg-ink hover:text-surface"
                }
              >
                <X className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="atelier-scroll flex-1 overflow-y-auto px-6 py-5">
              {children}
            </div>

            {/* Optional Sticky Footer */}
            {footer && (
              <div
                className={`border-t px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] ${
                  isParchment
                    ? "border-parchment-line bg-parchment"
                    : "border-line bg-paper/75"
                }`}
              >
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
