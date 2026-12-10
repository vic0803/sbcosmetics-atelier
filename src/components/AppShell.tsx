"use client";

import { MotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import type { AnnouncementBarConfig } from "@/lib/seo-config";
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

  useEffect(() => {
    if (activeOverlay === "cart" && !mounted.cart) {
      setMounted((prev) => ({ ...prev, cart: true }));
    } else if (activeOverlay === "account" && !mounted.account) {
      setMounted((prev) => ({ ...prev, account: true }));
    } else if (activeOverlay === "menu" && !mounted.menu) {
      setMounted((prev) => ({ ...prev, menu: true }));
    }
  }, [activeOverlay, mounted.account, mounted.cart, mounted.menu]);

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
  if (pathname?.startsWith("/admin")) {
    return (
      <MotionConfig reducedMotion="user">
        {children}
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <ScrollProgressBar />
      <Header announcement={announcement} />
      <div className="grid min-h-screen grid-cols-1 grid-rows-[1fr_auto]">
        <main className="min-w-0">{children}</main>
        <Footer />
      </div>
      <MobileBottomBar />
      <LazyDrawers />
      <Toast />
    </MotionConfig>
  );
}
