"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { useStore } from "@/context/StoreContext";
import { useHydrated } from "@/hooks/useHydrated";
import {
  applyConsentModeV2,
  type CookieConsentChoice,
  OPEN_COOKIE_SETTINGS_EVENT,
  readCookieConsent,
  saveCookieConsent,
} from "@/lib/cookie-consent";

export function CookieConsentBanner() {
  const { lang } = useStore();
  const hydrated = useHydrated();
  const [choice, setChoice] = useState<CookieConsentChoice | null>(null);
  const [forceOpen, setForceOpen] = useState(false);

  const saved = hydrated ? (choice ?? readCookieConsent()) : null;
  const open = hydrated && (forceOpen || saved === null);

  useEffect(() => {
    const initial = readCookieConsent();
    applyConsentModeV2(initial ?? "essential");

    const onReopen = () => setForceOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onReopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onReopen);
  }, []);

  if (!open) return null;

  const handleChoice = (next: CookieConsentChoice) => {
    saveCookieConsent(next);
    setChoice(next);
    setForceOpen(false);
  };

  const uk = lang === "uk";

  return (
    <aside
      role="region"
      aria-label={uk ? "Налаштування файлів cookie" : "Cookie preferences"}
      className="fixed inset-x-4 bottom-20 z-[var(--sb-z-popover)] mx-auto max-w-[680px] border border-line-strong bg-surface/96 p-4 text-ink shadow-(--sb-shadow-bar) backdrop-blur-md sm:p-5 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:mx-0 lg:w-[460px]"
    >
      <p className="sb-label font-bold tracking-[0.12em] text-ink uppercase">
        {uk ? "Файли Cookies" : "Cookie Preferences"}
      </p>
      <p className="mt-1.5 sb-meta text-ink-soft">
        {uk
          ? "Необхідні cookies забезпечують роботу кошика та кабінету. Аналітичні й маркетингові (GA4, Meta, TikTok) вмикаються лише за вашою згодою. "
          : "Essential cookies keep your bag and account working. Analytics and marketing cookies (GA4, Meta, TikTok) load only with your consent. "}
        <Link
          href="/privacy"
          className="font-semibold text-accent underline underline-offset-2 hover:text-ink"
        >
          {uk ? "Детальніше" : "Privacy Policy"}
        </Link>
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Button
          variant="primary"
          size="sm"
          onClick={() => handleChoice("all")}
          className="flex-1 sm:flex-none"
        >
          {uk ? "Прийняти" : "Accept All"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => handleChoice("essential")}
          className="flex-1 sm:flex-none"
        >
          {uk ? "Лише необхідні" : "Essential Only"}
        </Button>
      </div>
    </aside>
  );
}
