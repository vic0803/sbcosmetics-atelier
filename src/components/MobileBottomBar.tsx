"use client";

import {
  ArrowRight,
  BookOpen,
  Feather,
  Grid2x2,
  Grip,
  Home,
  MapPin,
  Sparkles,
  User,
} from "lucide-react";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/context/StoreContext";

const MORE_PREFIXES = ["/quiz", "/atelier", "/journal", "/contacts"];

function isMoreRoute(pathname: string): boolean {
  return MORE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function MobileBottomBar() {
  const pathname = usePathname();
  const { lang, cartCount, user, openOverlay, closeOverlay, activeOverlay } =
    useStore();

  const onMoreRoute = isMoreRoute(pathname);
  const isHome = pathname === "/";
  const [mode, setMode] = useState<"shop" | "more">(
    onMoreRoute ? "more" : "shop"
  );

  // Re-derive the dock mode when the route changes or a shop drawer opens (adjusting state
  // during render instead of in effects avoids a flash of the previous mode)
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMode(onMoreRoute ? "more" : "shop");
  }
  const [prevOverlay, setPrevOverlay] = useState(activeOverlay);
  if (prevOverlay !== activeOverlay) {
    setPrevOverlay(activeOverlay);
    if (activeOverlay === "cart" || activeOverlay === "account") setMode("shop");
  }

  // Hide on PDP because PDP has its own Sticky Buy bar
  if (pathname.startsWith("/product/")) {
    return null;
  }

  const labels = {
    home: lang === "uk" ? "Головна" : "Home",
    back: lang === "uk" ? "Назад" : "Back",
    catalog: lang === "uk" ? "Каталог" : "Catalog",
    account: lang === "uk" ? "Кабінет" : "Account",
    cart: lang === "uk" ? "Кошик" : "Bag",
    more: lang === "uk" ? "Ще" : "More",
    quiz: lang === "uk" ? "Підбір" : "Quiz",
    atelier: lang === "uk" ? "Ательє" : "Atelier",
    journal: lang === "uk" ? "Журнал" : "Journal",
    contacts: lang === "uk" ? "Контакти" : "Contacts",
  };

  const activeKey = activeOverlay
    ? activeOverlay
    : isHome
      ? "home"
      : pathname.startsWith("/catalog")
        ? "catalog"
        : pathname.startsWith("/account")
          ? "account"
          : pathname.startsWith("/quiz")
            ? "quiz"
            : pathname.startsWith("/atelier")
              ? "atelier"
              : pathname.startsWith("/journal")
                ? "journal"
                : pathname.startsWith("/contacts")
                  ? "contacts"
                  : "";

  const tabCls = (active: boolean) =>
    `relative flex h-full w-full min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[12px] font-semibold tracking-[0.01em] uppercase transition-colors ${
      active ? "text-accent" : "text-muted hover:text-ink"
    }`;

  const surfaceCls =
    "relative h-[60px] shrink-0 overflow-hidden rounded-none border border-line-strong/80 bg-surface/94 shadow-(--sb-shadow-bar) backdrop-blur-xl transition-[width] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)]";

  const activeIndicator = (
    <span className="absolute inset-x-2.5 top-0 h-[2px] rounded-none bg-accent" />
  );

  // When More is open:
  // - On Home or any More route (/quiz, /atelier, /journal, /contacts): left square is Home
  // - On another shop route (e.g. /catalog, /account): left square is Back (arrow pointing right, toward the closing menu)
  const showBackInLeftSquare = !onMoreRoute && !isHome;

  // Elevate dock above the Account login backdrop (z-[90]) while keeping CartDrawer (z-[90]) above the dock
  const isAboveAccountSheet = activeOverlay === "account" && !user;

  return (
    <nav
      aria-label={lang === "uk" ? "Мобільна навігація" : "Mobile navigation"}
      className={`pointer-events-none fixed inset-x-0 bottom-0 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] lg:hidden ${
        isAboveAccountSheet ? "z-[92]" : "z-40"
      }`}
    >
      <div className="pointer-events-auto mx-auto flex h-[60px] max-w-md items-stretch gap-2">
        {/* LEFT FLOATING BOX: 4-tab shop bar in "shop" mode, compresses smoothly to 60x60 Home/Back square in "more" mode */}
        <div
          className={surfaceCls}
          style={{
            width: mode === "shop" ? "calc(100% - 68px)" : "60px",
          }}
        >
          <div
            aria-hidden={mode !== "shop"}
            className={`grid h-full w-full min-w-[232px] grid-cols-4 transition-all duration-[var(--motion-medium)] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mode === "shop"
                ? "translate-x-0 opacity-100"
                : "pointer-events-none -translate-x-4 opacity-0"
            }`}
          >
            <Link
              href="/"
              tabIndex={mode === "shop" ? 0 : -1}
              onClick={() => closeOverlay()}
              className={tabCls(activeKey === "home")}
            >
              {activeKey === "home" && activeIndicator}
              <Home className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
              <span className="truncate">{labels.home}</span>
            </Link>

            <Link
              href="/catalog"
              tabIndex={mode === "shop" ? 0 : -1}
              onClick={() => closeOverlay()}
              className={tabCls(activeKey === "catalog")}
            >
              {activeKey === "catalog" && activeIndicator}
              <Grid2x2
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.75}
              />
              <span className="truncate">{labels.catalog}</span>
            </Link>

            {user ? (
              <Link
                href="/account"
                tabIndex={mode === "shop" ? 0 : -1}
                onClick={() => closeOverlay()}
                className={tabCls(activeKey === "account")}
              >
                {activeKey === "account" && activeIndicator}
                <span className="relative">
                  <User
                    className="h-[18px] w-[18px] shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-none bg-accent" />
                </span>
                <span className="truncate">{labels.account}</span>
              </Link>
            ) : (
              <button
                type="button"
                tabIndex={mode === "shop" ? 0 : -1}
                onClick={() => openOverlay("account")}
                className={tabCls(activeKey === "account")}
              >
                {activeKey === "account" && activeIndicator}
                <User
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.75}
                />
                <span className="truncate">{labels.account}</span>
              </button>
            )}

            <button
              type="button"
              tabIndex={mode === "shop" ? 0 : -1}
              onClick={() => openOverlay("cart")}
              className={tabCls(activeKey === "cart")}
            >
              {activeKey === "cart" && activeIndicator}
              <span className="relative">
                <BoutiqueBagIcon
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.75}
                />
                {cartCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-none bg-aqua px-1 sb-micro font-bold text-ink">
                    {cartCount}
                  </span>
                )}
              </span>
              <span className="truncate">{labels.cart}</span>
            </button>
          </div>

          {/* Collapsed 60x60 Home / Back button */}
          <div
            aria-hidden={mode !== "more"}
            className={`absolute inset-0 transition-opacity duration-[var(--motion-fast)] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mode === "more"
                ? "opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          >
            {showBackInLeftSquare ? (
              <button
                type="button"
                tabIndex={mode === "more" ? 0 : -1}
                onClick={() => setMode("shop")}
                aria-label={labels.back}
                className="btn-tactile flex h-full w-full flex-col items-center justify-center gap-1 px-0.5 sb-meta font-semibold tracking-[0.01em] text-ink uppercase transition-colors hover:text-accent"
              >
                <ArrowRight
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.75}
                />
                <span className="truncate">{labels.back}</span>
              </button>
            ) : onMoreRoute ? (
              <Link
                href="/"
                tabIndex={mode === "more" ? 0 : -1}
                onClick={() => {
                  closeOverlay();
                  setMode("shop");
                }}
                aria-label={labels.home}
                className="btn-tactile flex h-full w-full flex-col items-center justify-center gap-1 px-0.5 sb-meta font-semibold tracking-[0.01em] text-ink uppercase transition-colors hover:text-accent"
              >
                <Home
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.75}
                />
                <span className="truncate">{labels.home}</span>
              </Link>
            ) : (
              <button
                type="button"
                tabIndex={mode === "more" ? 0 : -1}
                onClick={() => setMode("shop")}
                aria-label={labels.home}
                className="btn-tactile flex h-full w-full flex-col items-center justify-center gap-1 px-0.5 sb-meta font-semibold tracking-[0.01em] text-accent uppercase transition-colors hover:text-ink"
              >
                <Home
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.75}
                />
                <span className="truncate">{labels.home}</span>
              </button>
            )}
          </div>
        </div>

        {/* RIGHT FLOATING BOX: 60x60 More square in "shop" mode, expands smoothly to 4-tab brand menu in "more" mode */}
        <div
          className={surfaceCls}
          style={{
            width: mode === "more" ? "calc(100% - 68px)" : "60px",
          }}
        >
          {/* Collapsed 60x60 More trigger */}
          <div
            aria-hidden={mode !== "shop"}
            className={`absolute inset-0 transition-opacity duration-[var(--motion-fast)] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mode === "shop"
                ? "opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          >
            <button
              type="button"
              tabIndex={mode === "shop" ? 0 : -1}
              onClick={() => {
                closeOverlay();
                setMode("more");
              }}
              aria-label={labels.more}
              aria-expanded={mode === "more"}
              className={`btn-tactile flex h-full w-full flex-col items-center justify-center gap-1 px-0.5 text-[12px] font-semibold tracking-[0.01em] uppercase transition-colors ${
                onMoreRoute ? "text-accent" : "text-ink hover:text-accent"
              }`}
            >
              <Grip
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.75}
              />
              <span className="truncate">{labels.more}</span>
            </button>
          </div>

          {/* Expanded 4-tab brand menu */}
          <div
            aria-hidden={mode !== "more"}
            className={`grid h-full w-full min-w-[232px] grid-cols-4 transition-all duration-[var(--motion-medium)] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mode === "more"
                ? "translate-x-0 opacity-100"
                : "pointer-events-none translate-x-4 opacity-0"
            }`}
          >
            <Link
              href="/quiz"
              tabIndex={mode === "more" ? 0 : -1}
              onClick={() => closeOverlay()}
              className={tabCls(activeKey === "quiz")}
            >
              {activeKey === "quiz" && activeIndicator}
              <Sparkles
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.75}
              />
              <span className="truncate">{labels.quiz}</span>
            </Link>

            <Link
              href="/atelier"
              tabIndex={mode === "more" ? 0 : -1}
              onClick={() => closeOverlay()}
              className={tabCls(activeKey === "atelier")}
            >
              {activeKey === "atelier" && activeIndicator}
              <Feather
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.75}
              />
              <span className="truncate">{labels.atelier}</span>
            </Link>

            <Link
              href="/journal"
              tabIndex={mode === "more" ? 0 : -1}
              onClick={() => closeOverlay()}
              className={tabCls(activeKey === "journal")}
            >
              {activeKey === "journal" && activeIndicator}
              <BookOpen
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.75}
              />
              <span className="truncate">{labels.journal}</span>
            </Link>

            <Link
              href="/contacts"
              tabIndex={mode === "more" ? 0 : -1}
              onClick={() => closeOverlay()}
              className={tabCls(activeKey === "contacts")}
            >
              {activeKey === "contacts" && activeIndicator}
              <MapPin
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={1.75}
              />
              <span className="truncate">{labels.contacts}</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
