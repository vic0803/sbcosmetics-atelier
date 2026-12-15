"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Heart, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { LUXURY_EASE } from "@/components/MotionPrimitives";

interface WishlistButtonProps {
  productId: string;
  className?: string;
  iconClassName?: string;
  strokeWidth?: number;
  activeClassName?: string;
  inactiveClassName?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
}

export function WishlistButton({
  productId,
  className = "btn-tactile flex h-10 w-10 shrink-0 items-center justify-center transition-colors",
  iconClassName = "h-5 w-5",
  strokeWidth = 1.75,
  activeClassName = "text-accent",
  inactiveClassName = "text-ink/75 hover:text-accent",
}: WishlistButtonProps) {
  const { lang, t, user, isWishlisted, toggleWishlist, openOverlay } =
    useStore();

  const liked = isWishlisted(productId);
  const [promptOpen, setPromptOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const computeCoords = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(268, vw - 24);
    const estimatedHeight = 64;

    const rawLeft = rect.right - width;
    const left = Math.max(12, Math.min(rawLeft, vw - width - 12));

    const belowTop = rect.bottom + 8;
    const top =
      belowTop + estimatedHeight <= vh - 12
        ? belowTop
        : Math.max(12, rect.top - estimatedHeight - 8);

    setCoords({ top, left, width });
  };

  useLayoutEffect(() => {
    if (!promptOpen) return;
    computeCoords();
  }, [promptOpen]);

  useEffect(() => {
    if (!promptOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        buttonRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setPromptOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPromptOpen(false);
    };

    const handleScrollOrResize = () => {
      setPromptOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [promptOpen]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      setPromptOpen((prev) => !prev);
      return;
    }

    toggleWishlist(productId);
  };

  const handleOpenLogin = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setPromptOpen(false);
    openOverlay("account");
  };

  const handleDismiss = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setPromptOpen(false);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        aria-label={
          liked ? t("common.removedFromWishlist") : t("common.savedToWishlist")
        }
        aria-pressed={liked}
        aria-expanded={!user ? promptOpen : undefined}
        className={`${className} ${liked ? activeClassName : inactiveClassName}`}
      >
        <Heart
          className={iconClassName}
          strokeWidth={strokeWidth}
          fill={liked ? "currentColor" : "none"}
        />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {promptOpen && coords && !user && (
              <motion.div
                ref={popoverRef}
                role="dialog"
                aria-label={
                  lang === "uk"
                    ? "Увійти в кабінет"
                    : "Sign in to your account"
                }
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: LUXURY_EASE }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                }}
                className="z-[90] flex items-stretch rounded-none border border-pearl/15 border-l-2 border-l-[#7CCBE0] bg-ink text-pearl shadow-[0_14px_36px_rgba(14,22,30,0.32)]"
              >
                <button
                  type="button"
                  onClick={handleOpenLogin}
                  className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2.5 text-left transition-colors hover:bg-pearl/5"
                >
                  <span className="text-[10px] font-bold tracking-[0.15em] text-[#7CCBE0] uppercase">
                    {lang === "uk" ? "Увійти в кабінет" : "Sign in to account"}
                  </span>
                  <span className="mt-0.5 text-xs leading-snug text-pearl/90">
                    {lang === "uk"
                      ? "Щоб зберігати товари в обране →"
                      : "To save favourites to your list →"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label={lang === "uk" ? "Закрити" : "Close"}
                  className="flex w-10 shrink-0 items-center justify-center border-l border-pearl/15 text-pearl/65 transition-colors hover:bg-pearl/5 hover:text-pearl"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
