import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import {
  PRODUCTS,
  type ActiveDetail,
  type Category,
  type LocalizedText,
  type Product,
  type RitualStep,
  type SkinConcern,
  type SkinType,
} from "@/data/products";
import { assetPath } from "@/lib/assets";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "./prisma";

export interface FaqItem {
  q: string;
  a: string;
}

export interface ProductSeoMeta {
  seoTitle: LocalizedText;
  seoDescription: LocalizedText;
  seoKeywords: LocalizedText;
  ogImageUrl: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  aiSummary: LocalizedText;
  faq: {
    uk: FaqItem[];
    en: FaqItem[];
  };
}

export interface StorefrontProduct extends Product {
  slug: string;
  sku: string;
  inStock: boolean;
  updatedAt: string;
  seo: ProductSeoMeta;
}

const STATIC_PRODUCT_MAP = new Map<string, Product>(
  PRODUCTS.map((p) => [p.id, p])
);

function parseFaqJson(raw: unknown): FaqItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is { q: string; a: string } =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).q === "string" &&
        typeof (item as Record<string, unknown>).a === "string" &&
        ((item as Record<string, unknown>).q as string).trim().length > 0
    )
    .map((item) => ({ q: item.q.trim(), a: item.a.trim() }));
}

function asLocalized(
  raw: unknown,
  fallback?: LocalizedText
): LocalizedText | undefined {
  if (
    raw &&
    typeof raw === "object" &&
    typeof (raw as Record<string, unknown>).uk === "string" &&
    typeof (raw as Record<string, unknown>).en === "string"
  ) {
    return {
      uk: (raw as Record<string, unknown>).uk as string,
      en: (raw as Record<string, unknown>).en as string,
    };
  }
  return fallback;
}

function normalizeImageUrl(url: string): string {
  return resolveMediaUrl(url);
}

function staticToStorefrontProduct(p: Product): StorefrontProduct {
  return {
    ...p,
    slug: p.id,
    sku: `SB-${p.id.toUpperCase()}`,
    inStock: true,
    updatedAt: new Date(0).toISOString(),
    seo: {
      seoTitle: p.name,
      seoDescription: p.shortTagline,
      seoKeywords: { uk: "", en: "" },
      ogImageUrl: p.image,
      canonicalUrl: null,
      noIndex: false,
      aiSummary: { uk: "", en: "" },
      faq: { uk: [], en: [] },
    },
  };
}

async function fetchStorefrontProductsRaw(): Promise<StorefrontProduct[]> {
  try {
    const rows = await prisma.product.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        categoryId: { not: "sets" },
      },
      include: {
        translations: true,
        variants: {
          where: { isActive: true, deletedAt: null, isBundle: false },
          orderBy: { sortOrder: "asc" },
          include: {
            translations: true,
            inventoryLots: {
              where: { status: "active", currentQty: { gt: 0 } },
              select: { currentQty: true },
            },
          },
        },
        media: {
          where: { mediaType: "image" },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: [{ createdAt: "asc" }],
    });

    if (rows.length === 0) {
      return PRODUCTS.map(staticToStorefrontProduct);
    }

    return rows.map((row): StorefrontProduct => {
      const staticRef = STATIC_PRODUCT_MAP.get(row.id);
      const trUk = row.translations.find((t) => t.locale === "uk");
      const trEn = row.translations.find((t) => t.locale === "en");
      const attrs = (
        row.attributes && typeof row.attributes === "object"
          ? row.attributes
          : {}
      ) as Record<string, unknown>;

      const categoryRaw = row.categoryId;
      const category: Category =
        categoryRaw === "face" || categoryRaw === "body" || categoryRaw === "hair"
          ? categoryRaw
          : staticRef?.category ?? "face";

      const ritualStep =
        (attrs.ritualStep as RitualStep | undefined) ??
        staticRef?.ritualStep ??
        "treat";
      const stepNumber =
        (attrs.stepNumber as string | undefined) ??
        staticRef?.stepNumber ??
        "01";
      const badge =
        attrs.badge === "bestseller" || attrs.badge === "new"
          ? attrs.badge
          : attrs.badge === null
            ? null
            : staticRef?.badge ?? null;

      const rating =
        typeof attrs.rating === "number"
          ? attrs.rating
          : staticRef?.rating ?? 4.9;
      const reviews =
        typeof attrs.reviews === "number"
          ? attrs.reviews
          : staticRef?.reviews ?? 0;

      const gallery =
        row.media.length > 0
          ? row.media.map((m) => normalizeImageUrl(m.url))
          : staticRef?.gallery ?? [assetPath("/assets/products/serum-gel.jpg")];
      const primaryImage = gallery[0] ?? assetPath("/assets/products/serum-gel.jpg");

      const variants =
        row.variants.length > 0
          ? row.variants.map((v) => {
              const vUk = v.translations.find((t) => t.locale === "uk")?.title;
              const vEn = v.translations.find((t) => t.locale === "en")?.title;
              return {
                label: {
                  uk: vUk || vEn || v.sku,
                  en: vEn || vUk || v.sku,
                },
                price: Math.round(v.priceMinor / 100),
              };
            })
          : staticRef?.variants ?? [{ label: { uk: "50 мл", en: "50 ml" }, price: 0 }];

      const basePrice = variants[0]?.price ?? staticRef?.price ?? 0;

      const totalStock = row.variants.reduce(
        (sum, v) =>
          sum + v.inventoryLots.reduce((lotSum, l) => lotSum + l.currentQty, 0),
        0
      );

      const parseBenefits = (
        desc: string | null | undefined,
        fallback: string[]
      ): string[] => {
        if (!desc || !desc.trim()) return fallback;
        return desc
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
      };

      const activesRaw = attrs.actives;
      const actives: ActiveDetail[] =
        Array.isArray(activesRaw) &&
        activesRaw.length > 0 &&
        typeof activesRaw[0] === "object"
          ? (activesRaw as ActiveDetail[])
          : staticRef?.actives ?? [];

      const skinTypes = Array.isArray(attrs.skinTypes)
        ? (attrs.skinTypes as SkinType[])
        : staticRef?.skinTypes ?? ["all"];

      const concerns = Array.isArray(attrs.concerns)
        ? (attrs.concerns as SkinConcern[])
        : staticRef?.concerns ?? ["hydration"];

      const amPmRaw = attrs.timeOfDay;
      const amPm: Product["amPm"] =
        amPmRaw === "am-pm" || amPmRaw === "am" || amPmRaw === "pm"
          ? amPmRaw
          : staticRef?.amPm ?? "am-pm";

      const name: LocalizedText = {
        uk: trUk?.name || staticRef?.name.uk || row.slug,
        en: trEn?.name || trUk?.name || staticRef?.name.en || row.slug,
      };

      const shortTagline: LocalizedText = {
        uk: trUk?.shortDescription || staticRef?.shortTagline.uk || "",
        en: trEn?.shortDescription || staticRef?.shortTagline.en || "",
      };

      return {
        id: row.slug,
        slug: row.slug,
        sku: row.variants[0]?.sku ?? `SB-${row.slug.toUpperCase()}`,
        inStock: row.variants.length === 0 ? true : totalStock > 0 || !staticRef,
        updatedAt: row.updatedAt.toISOString(),
        category,
        ritualStep,
        stepNumber,
        badge,
        rating,
        reviews,
        image: primaryImage,
        gallery,
        line: asLocalized(attrs.line, staticRef?.line),
        productType: asLocalized(attrs.productType, staticRef?.productType) ?? {
          uk: "Догляд Sophie Bilynska",
          en: "Sophie Bilynska Care",
        },
        name,
        shortTagline,
        texture: asLocalized(attrs.texture, staticRef?.texture) ?? {
          uk: "Натуральна ботанічна формула",
          en: "Natural botanical formula",
        },
        price: basePrice,
        variants,
        skinTypes,
        concerns,
        actives,
        inci: row.inciIngredients || staticRef?.inci || "",
        benefits: {
          uk: parseBenefits(trUk?.description, staticRef?.benefits.uk ?? []),
          en: parseBenefits(trEn?.description, staticRef?.benefits.en ?? []),
        },
        usage: {
          uk: trUk?.howToUse || staticRef?.usage.uk || "",
          en: trEn?.howToUse || staticRef?.usage.en || "",
        },
        amPm,
        seo: {
          seoTitle: {
            uk: trUk?.seoTitle || name.uk,
            en: trEn?.seoTitle || name.en,
          },
          seoDescription: {
            uk: trUk?.seoDescription || shortTagline.uk,
            en: trEn?.seoDescription || shortTagline.en,
          },
          seoKeywords: {
            uk: trUk?.seoKeywords || "",
            en: trEn?.seoKeywords || "",
          },
          ogImageUrl: trUk?.ogImageUrl || trEn?.ogImageUrl || primaryImage,
          canonicalUrl: trUk?.canonicalUrl || trEn?.canonicalUrl || null,
          noIndex: Boolean(trUk?.noIndex || trEn?.noIndex),
          aiSummary: {
            uk: trUk?.aiSummary || "",
            en: trEn?.aiSummary || "",
          },
          faq: {
            uk: parseFaqJson(trUk?.faqJson),
            en: parseFaqJson(trEn?.faqJson),
          },
        },
      };
    });
  } catch {
    return PRODUCTS.map(staticToStorefrontProduct);
  }
}

export const getStorefrontProducts = unstable_cache(
  fetchStorefrontProductsRaw,
  ["storefront-catalog-products"],
  {
    revalidate: 120,
    tags: ["catalog", "seo"],
  }
);

export async function getStorefrontProductBySlug(
  slug: string
): Promise<StorefrontProduct | null> {
  const products = await getStorefrontProducts();
  return products.find((p) => p.slug === slug || p.id === slug) ?? null;
}

export function revalidateCatalogCache(slug?: string): void {
  try {
    revalidateTag("catalog", { expire: 0 });
    revalidateTag("seo", { expire: 0 });
    revalidatePath("/");
    revalidatePath("/catalog");
    revalidatePath("/sitemap.xml");
    revalidatePath("/robots.txt");
    revalidatePath("/llms.txt");
    revalidatePath("/llms-full.txt");
    if (slug) {
      revalidatePath(`/product/${slug}`);
    }
  } catch {
    // Ignore outside request context
  }
}
