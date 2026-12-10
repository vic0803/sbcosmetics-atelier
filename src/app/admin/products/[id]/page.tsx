import { notFound } from "next/navigation";
import {
  AdminProductEditorClient,
  type AdminProductDetail,
} from "@/components/admin/AdminProductEditorClient";
import { CONTENT_ROLES, requireAdminPage } from "@/lib/admin-auth";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function parseFaq(raw: unknown): Array<{ q: string; a: string }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is { q: string; a: string } =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).q === "string" &&
        typeof (item as Record<string, unknown>).a === "string"
    )
    .map((item) => ({ q: item.q, a: item.a }));
}

export default async function AdminProductEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdminPage(CONTENT_ROLES);
  if (!admin) return null;

  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: { deletedAt: null, OR: [{ id }, { slug: id }] },
    include: {
      translations: true,
      variants: {
        where: { deletedAt: null },
        orderBy: { sortOrder: "asc" },
        include: { translations: true },
      },
      media: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!product) notFound();

  const trUk = product.translations.find((t) => t.locale === "uk");
  const trEn = product.translations.find((t) => t.locale === "en");
  const attrs = (
    product.attributes && typeof product.attributes === "object"
      ? product.attributes
      : {}
  ) as Record<string, unknown>;

  const initial: AdminProductDetail = {
    id: product.id,
    slug: product.slug,
    categoryId: product.categoryId,
    inciIngredients: product.inciIngredients ?? "",
    isActive: product.isActive,
    badge:
      attrs.badge === "bestseller" || attrs.badge === "new"
        ? attrs.badge
        : null,
    ritualStep:
      typeof attrs.ritualStep === "string" ? attrs.ritualStep : "treat",
    timeOfDay:
      attrs.timeOfDay === "am" || attrs.timeOfDay === "pm"
        ? attrs.timeOfDay
        : "am-pm",
    translations: {
      uk: {
        name: trUk?.name ?? "",
        shortDescription: trUk?.shortDescription ?? "",
        description: trUk?.description ?? "",
        howToUse: trUk?.howToUse ?? "",
        seoTitle: trUk?.seoTitle ?? "",
        seoDescription: trUk?.seoDescription ?? "",
        seoKeywords: trUk?.seoKeywords ?? "",
        ogImageUrl: trUk?.ogImageUrl ?? "",
        canonicalUrl: trUk?.canonicalUrl ?? "",
        noIndex: Boolean(trUk?.noIndex),
        aiSummary: trUk?.aiSummary ?? "",
        faqJson: parseFaq(trUk?.faqJson),
      },
      en: {
        name: trEn?.name ?? "",
        shortDescription: trEn?.shortDescription ?? "",
        description: trEn?.description ?? "",
        howToUse: trEn?.howToUse ?? "",
        seoTitle: trEn?.seoTitle ?? "",
        seoDescription: trEn?.seoDescription ?? "",
        seoKeywords: trEn?.seoKeywords ?? "",
        ogImageUrl: trEn?.ogImageUrl ?? "",
        canonicalUrl: trEn?.canonicalUrl ?? "",
        noIndex: Boolean(trEn?.noIndex),
        aiSummary: trEn?.aiSummary ?? "",
        faqJson: parseFaq(trEn?.faqJson),
      },
    },
    variants: product.variants.map((v, idx) => ({
      id: v.id,
      sku: v.sku,
      titleUk: v.translations.find((t) => t.locale === "uk")?.title ?? "",
      titleEn: v.translations.find((t) => t.locale === "en")?.title ?? "",
      volumeMl: v.volumeMl,
      weightG: v.weightG,
      priceUah: Math.round(v.priceMinor / 100),
      compareAtPriceUah:
        v.compareAtPriceMinor != null
          ? Math.round(v.compareAtPriceMinor / 100)
          : null,
      isActive: v.isActive,
      sortOrder: v.sortOrder ?? idx,
    })),
    media: product.media.map((m) => ({
      id: m.id,
      url: resolveMediaUrl(m.url),
      altUk: m.altUk ?? "",
      altEn: m.altEn ?? "",
      sortOrder: m.sortOrder,
    })),
  };

  return <AdminProductEditorClient initialProduct={initial} />;
}
