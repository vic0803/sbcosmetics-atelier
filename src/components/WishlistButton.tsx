"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Heart, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { MOTION_DURATION_SEC, MOTION_EASE } from "@/lib/motion";
import { IconButton } from "@/components/ui";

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
  className = "btn-tactile flex shrink-0 items-center justify-center transition-colors",
  iconClassName = "h-5 w-5",
  strokeWidth = 1.75,
  activeClassName = "text-accent",
  inactiveClassName = "text-ink/75 hover:text-accent",
}: WishlistButtonProps) {
  const { lang, user, isWishlisted, toggleWishlist, openOverlay } =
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
      <IconButton
        ref={buttonRef}
        variant="ghost"
        size="md"
        onClick={handleClick}
        aria-label={
          liked
            ? lang === "uk"
              ? "Видалити з обраного"
              : "Remove from wishlist"
            : lang === "uk"
              ? "Додати в обране"
              : "Add to wishlist"
        }
        aria-pressed={liked}
        aria-expanded={!user ? promptOpen : undefined}
        className={`hover:bg-transparent ${className} ${liked ? activeClassName : inactiveClassName}`}
      >
        <Heart
          className={iconClassName}
          strokeWidth={strokeWidth}
          fill={liked ? "currentColor" : "none"}
        />
      </IconButton>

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
                transition={{ duration: MOTION_DURATION_SEC.normal, ease: MOTION_EASE.out }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                }}
                className="z-[90] flex items-stretch rounded-none border border-pearl/15 border-l-2 border-l-aqua bg-ink text-pearl shadow-[0_14px_36px_rgba(14,22,30,0.32)]"
              >
                <button
                  type="button"
                  onClick={handleOpenLogin}
                  className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2.5 text-left transition-colors hover:bg-pearl/5"
                >
                  <span className="text-(length:--sb-font-micro) font-bold tracking-[0.15em] text-aqua uppercase">
                    {lang === "uk" ? "Увійти в кабінет" : "Sign in to account"}
                  </span>
                  <span className="mt-0.5 text-(length:--sb-font-label) leading-snug text-pearl/90">
                    {lang === "uk"
                      ? "Щоб зберігати товари в обране →"
                      : "To save favourites to your list →"}
                  </span>
                </button>

                <IconButton
                  variant="inverse"
                  size="sm"
                  icon={X}
                  iconStrokeWidth={1.8}
                  onClick={handleDismiss}
                  aria-label={lang === "uk" ? "Закрити" : "Close"}
                  className="h-auto border-0 border-l border-pearl/15 text-pearl/65 hover:bg-pearl/5 hover:text-pearl"
                />
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
