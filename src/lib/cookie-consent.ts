export type CookieConsentChoice = "all" | "essential";

export const COOKIE_CONSENT_STORAGE_KEY = "sb_cookie_consent_v1";
export const COOKIE_CONSENT_CHANGE_EVENT = "sb:cookie-consent-change";
export const OPEN_COOKIE_SETTINGS_EVENT = "sb:open-cookie-settings";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function readCookieConsent(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    return raw === "all" || raw === "essential" ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Syncs Google Consent Mode v2 state (GA4 / Google Ads) and notifies
 * optional analytics/marketing loaders (Meta Pixel, TikTok Pixel).
 */
export function applyConsentModeV2(choice: CookieConsentChoice): void {
  if (typeof window === "undefined") return;
  const granted = choice === "all" ? "granted" : "denied";

  window.dataLayer = window.dataLayer || [];
  const gtag =
    window.gtag ??
    function (...args: unknown[]) {
      window.dataLayer?.push(args);
    };

  gtag("consent", "update", {
    analytics_storage: granted,
    ad_storage: granted,
    ad_user_data: granted,
    ad_personalization: granted,
    functionality_storage: "granted",
    security_storage: "granted",
  });
}

export function saveCookieConsent(choice: CookieConsentChoice): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, choice);
  } catch {
    // Ignore storage quota / private mode failures
  }
  applyConsentModeV2(choice);
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_CHANGE_EVENT, { detail: choice }));
}

export function openCookieSettings(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}
