import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import {
  DEFAULT_SITE_SEO,
  normalizeAiBotPolicy,
  type SiteSeoSettings,
} from "./seo-shared";


// Re-exported for server code that already imports from here
export {
  AI_BOT_NAMES,
  DEFAULT_AI_BOT_POLICY,
  DEFAULT_SITE_SEO,
  safeJsonLd,
  isSafeHref,
  sanitizeSafeHref,
  getSiteUrl,
} from "./seo-shared";
export type { AiBotName, AiBotPolicy, AnnouncementBarConfig, SiteSeoSettings } from "./seo-shared";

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
