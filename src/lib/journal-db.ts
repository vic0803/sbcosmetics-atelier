import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import {
  JOURNAL_ARTICLES,
  type JournalArticle,
  type JournalSection,
} from "@/data/journal";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "./prisma";

export interface StorefrontJournalArticle extends JournalArticle {
  id: string;
  isPublished: boolean;
  publishedAt: string;
  seoTitle: { uk: string; en: string };
  seoDescription: { uk: string; en: string };
}

function parseSections(raw: unknown): JournalSection[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is JournalSection =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).heading === "object" &&
        typeof (item as Record<string, unknown>).body === "object"
    )
    .map((s) => ({
      heading: {
        uk: String(s.heading?.uk ?? ""),
        en: String(s.heading?.en ?? ""),
      },
      body: {
        uk: String(s.body?.uk ?? ""),
        en: String(s.body?.en ?? ""),
      },
    }));
}

function parseFeaturedIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === "string" && v.length > 0);
}

function staticToStorefront(a: JournalArticle): StorefrontJournalArticle {
  return {
    ...a,
    id: a.slug,
    isPublished: true,
    publishedAt: new Date(0).toISOString(),
    seoTitle: a.title,
    seoDescription: a.excerpt,
  };
}

async function fetchPublishedJournalRaw(): Promise<StorefrontJournalArticle[]> {
  try {
    const rows = await prisma.journalArticle.findMany({
      where: { isPublished: true },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    });
    if (rows.length === 0) {
      return JOURNAL_ARTICLES.map(staticToStorefront);
    }

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      isPublished: row.isPublished,
      publishedAt: row.publishedAt.toISOString(),
      cover: resolveMediaUrl(row.coverUrl),
      category: { uk: row.categoryUk, en: row.categoryEn },
      readTime: { uk: row.readTimeUk, en: row.readTimeEn },
      date: {
        uk:
          row.dateLabelUk ||
          row.publishedAt.toLocaleDateString("uk-UA", {
            month: "long",
            year: "numeric",
          }),
        en:
          row.dateLabelEn ||
          row.publishedAt.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          }),
      },
      title: { uk: row.titleUk, en: row.titleEn },
      excerpt: { uk: row.excerptUk, en: row.excerptEn },
      sections: parseSections(row.sectionsJson),
      featuredProductIds: parseFeaturedIds(row.featuredProductIds),
      seoTitle: {
        uk: row.seoTitleUk || row.titleUk,
        en: row.seoTitleEn || row.titleEn,
      },
      seoDescription: {
        uk: row.seoDescriptionUk || row.excerptUk,
        en: row.seoDescriptionEn || row.excerptEn,
      },
    }));
  } catch {
    return JOURNAL_ARTICLES.map(staticToStorefront);
  }
}

export const getPublishedJournalArticles = unstable_cache(
  fetchPublishedJournalRaw,
  ["storefront-journal-articles"],
  {
    revalidate: 120,
    tags: ["journal", "seo"],
  }
);

export async function getPublishedJournalBySlug(
  slug: string
): Promise<StorefrontJournalArticle | null> {
  const articles = await getPublishedJournalArticles();
  return articles.find((a) => a.slug === slug) ?? null;
}

export function revalidateJournalCache(slug?: string): void {
  try {
    revalidateTag("journal", { expire: 0 });
    revalidateTag("seo", { expire: 0 });
    revalidatePath("/journal");
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");
    if (slug) revalidatePath(`/journal/${slug}`);
  } catch {
    // Ignore outside request context
  }
}
