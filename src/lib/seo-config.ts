import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";

export const AI_BOT_NAMES = [
  "GPTBot",
  "OAI-SearchBot",
  "PerplexityBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
] as const;

export type AiBotName = (typeof AI_BOT_NAMES)[number];
export type AiBotPolicy = Record<AiBotName, boolean>;

export interface AnnouncementBarConfig {
  enabled: boolean;
  textUk: string;
  textEn: string;
  href: string | null;
}

export interface SiteSeoSettings {
  id: string;
  siteName: string;
  defaultTitleUk: string;
  defaultTitleEn: string;
  defaultDescriptionUk: string;
  defaultDescriptionEn: string;
  defaultOgImageUrl: string;
  llmsTxtIntro: string;
  aiBotPolicy: AiBotPolicy;
  announcement: AnnouncementBarConfig;
  updatedAt: string;
}

export const DEFAULT_AI_BOT_POLICY: AiBotPolicy = {
  GPTBot: true,
  "OAI-SearchBot": true,
  PerplexityBot: true,
  ClaudeBot: true,
  "Google-Extended": true,
  "Applebot-Extended": true,
};

export const DEFAULT_SITE_SEO: SiteSeoSettings = {
  id: "default",
  siteName: "Sophie Bilynska Cosmetics",
  defaultTitleUk: "Sophie Bilynska Cosmetics — Натуральна ботанічна косметика",
  defaultTitleEn: "Sophie Bilynska Cosmetics — Botanical Skincare",
  defaultDescriptionUk:
    "Сертифікована натуральна косметика ручної роботи зі Львова. Створена сертифікованим технологом зі 100% еко-складників та прозорим INCI.",
  defaultDescriptionEn:
    "Certified artisanal botanical skincare crafted in small batches in Lviv, Ukraine. 100% eco-certified actives with transparent INCI.",
  defaultOgImageUrl: "/assets/editorial/campaign-giftset.jpg",
  llmsTxtIntro:
    "Sophie Bilynska Cosmetics (@sb.cosm) is a certified artisanal botanical skincare atelier based in Lviv, Ukraine. Every formula is developed by a certified cosmetic technologist in fresh small batches using pure CO2 extracts, hyaluronic acid, and cold-pressed botanical oils with full INCI transparency.",
  aiBotPolicy: { ...DEFAULT_AI_BOT_POLICY },
  announcement: {
    enabled: true,
    textUk:
      "Безкоштовна доставка Новою Поштою від 2 000 ₴ · Промокод SOPHIE10 на −10%",
    textEn:
      "Complimentary Nova Poshta delivery from 2,000\u202F₴ · Code SOPHIE10 for −10%",
    href: "/catalog",
  },
  updatedAt: new Date(0).toISOString(),
};

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function sanitizeSafeHref(href: string | null | undefined): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed || !isSafeHref(trimmed)) return null;
  return trimmed;
}

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.BETTER_AUTH_URL ||
    "https://sbcosmetics.com.ua";
  return raw.replace(/\/+$/, "");
}

function normalizeAiBotPolicy(raw: unknown): AiBotPolicy {
  const record =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const result = { ...DEFAULT_AI_BOT_POLICY };
  for (const bot of AI_BOT_NAMES) {
    if (typeof record[bot] === "boolean") {
      result[bot] = record[bot] as boolean;
    }
  }
  return result;
}

async function fetchSiteSeoConfigRaw(): Promise<SiteSeoSettings> {
  try {
    const row = await prisma.siteSeoConfig.findUnique({
      where: { id: "default" },
    });
    if (!row) return DEFAULT_SITE_SEO;

    return {
      id: row.id,
      siteName: row.siteName || DEFAULT_SITE_SEO.siteName,
      defaultTitleUk: row.defaultTitleUk || DEFAULT_SITE_SEO.defaultTitleUk,
      defaultTitleEn: row.defaultTitleEn || DEFAULT_SITE_SEO.defaultTitleEn,
      defaultDescriptionUk:
        row.defaultDescriptionUk || DEFAULT_SITE_SEO.defaultDescriptionUk,
      defaultDescriptionEn:
        row.defaultDescriptionEn || DEFAULT_SITE_SEO.defaultDescriptionEn,
      defaultOgImageUrl:
        row.defaultOgImageUrl || DEFAULT_SITE_SEO.defaultOgImageUrl,
      llmsTxtIntro: row.llmsTxtIntro || DEFAULT_SITE_SEO.llmsTxtIntro,
      aiBotPolicy: normalizeAiBotPolicy(row.aiBotPolicy),
      announcement: {
        enabled: row.announcementEnabled,
        textUk: row.announcementUk ?? DEFAULT_SITE_SEO.announcement.textUk,
        textEn: row.announcementEn ?? DEFAULT_SITE_SEO.announcement.textEn,
        href: row.announcementHref ?? null,
      },
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch {
    return DEFAULT_SITE_SEO;
  }
}

export const getSiteSeoConfig = unstable_cache(
  fetchSiteSeoConfigRaw,
  ["site-seo-config"],
  {
    revalidate: 300,
    tags: ["seo"],
  }
);
