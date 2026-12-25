"use client";

import { MotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import type { AnnouncementBarConfig } from "@/lib/seo-shared";
import { CookieConsentBanner } from "./CookieConsentBanner";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { MobileBottomBar } from "./MobileBottomBar";
import { ScrollProgressBar } from "./MotionPrimitives";
import { Toast } from "./Toast";

const CartDrawer = dynamic(
  () => import("./CartDrawer").then((m) => m.CartDrawer),
  { ssr: false }
);
const AccountDrawer = dynamic(
  () => import("./AccountDrawer").then((m) => m.AccountDrawer),
  { ssr: false }
);
const MobileMenuDrawer = dynamic(
  () => import("./MobileMenuDrawer").then((m) => m.MobileMenuDrawer),
  { ssr: false }
);

function LazyDrawers() {
  const { activeOverlay } = useStore();
  const [mounted, setMounted] = useState({
    cart: false,
    account: false,
    menu: false,
  });

  // Warm up drawer JS chunks while the browser is idle so the very first click is instant
  useEffect(() => {
    const warmUp = () => {
      void import("./CartDrawer");
      void import("./AccountDrawer");
      void import("./MobileMenuDrawer");
    };
    const id = window.setTimeout(warmUp, 1200);
    return () => window.clearTimeout(id);
  }, []);

  // Keep a drawer mounted after its first open (so its exit animation and state survive).
  // Adjusting state during render avoids an extra effect-driven re-render.
  if (
    (activeOverlay === "cart" || activeOverlay === "account" || activeOverlay === "menu") &&
    !mounted[activeOverlay]
  ) {
    setMounted((prev) => ({ ...prev, [activeOverlay]: true }));
  }

  return (
    <>
      {(mounted.menu || activeOverlay === "menu") && <MobileMenuDrawer />}
      {(mounted.cart || activeOverlay === "cart") && <CartDrawer />}
      {(mounted.account || activeOverlay === "account") && <AccountDrawer />}
    </>
  );
}

export function AppShell({
  children,
  announcement,
}: {
  children: ReactNode;
  announcement?: AnnouncementBarConfig;
}) {
  const pathname = usePathname();
  const { activeOverlay } = useStore();
  const isOverlayOpen = activeOverlay !== null;

  if (pathname?.startsWith("/admin")) {
    return (
      <MotionConfig reducedMotion="user">
        {children}
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div inert={isOverlayOpen}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-none focus:bg-ink focus:px-4 focus:py-2.5 focus:text-(length:--sb-font-label) focus:font-bold focus:tracking-[0.14em] focus:text-pearl focus:uppercase focus:shadow-lg"
        >
          Skip to main content
        </a>
        <ScrollProgressBar />
        <Header announcement={announcement} />
        <div className="grid min-h-screen grid-cols-1 grid-rows-[1fr_auto]">
          <main id="main-content" tabIndex={-1} className="min-w-0 outline-none">
            {children}
          </main>
          <Footer />
        </div>
      </div>
      <MobileBottomBar />
      <CookieConsentBanner />
      <LazyDrawers />
      <Toast />
    </MotionConfig>
  );
}
