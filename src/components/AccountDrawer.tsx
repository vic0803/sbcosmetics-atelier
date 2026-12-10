"use client";

import { LogOut } from "lucide-react";
import { Suspense } from "react";
import { useStore } from "@/context/StoreContext";
import { AccountPageClient } from "./account/AccountPageClient";
import { SlideSheet } from "./SlideSheet";

export function AccountDrawer() {
  const { activeOverlay, closeOverlay, lang, t, user, logout } = useStore();

  return (
    <SlideSheet
      open={activeOverlay === "account"}
      onClose={closeOverlay}
      surface="parchment"
      width="panel"
      closeOnBackdrop={false}
      aboveMobileNav={!user}
      title={
        user
          ? user.name.trim() || (lang === "uk" ? "Мій кабінет" : "My Account")
          : t("auth.title")
      }
      subtitle={user ? user.email : "Sophie Bilynska Atelier"}
      footer={
        user ? (
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                logout();
              }}
              className="inline-flex items-center gap-2 py-1 text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.6} />
              <span>{t("auth.logout")}</span>
            </button>
          </div>
        ) : undefined
      }
    >
      <Suspense fallback={null}>
        <AccountPageClient embedded onCloseDrawer={closeOverlay} />
      </Suspense>
    </SlideSheet>
  );
}
