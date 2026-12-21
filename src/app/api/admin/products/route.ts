import type { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CONTENT_ROLES,
  logAuditEvent,
  requireAdminApi,
  STAFF_ROLES,
} from "@/lib/admin-auth";
import { revalidateCatalogCache } from "@/lib/catalog";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "@/lib/prisma";

const createProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase latin letters, digits, or hyphens"),
  categoryId: z.enum(["face", "body", "hair", "sets"]).default("face"),
  isActive: z.boolean().default(false),
  nameUk: z.string().trim().min(2).max(200),
  nameEn: z.string().trim().min(2).max(200),
  shortDescriptionUk: z.string().trim().max(500).optional().default(""),
  shortDescriptionEn: z.string().trim().max(500).optional().default(""),
  priceUah: z.number().min(0).default(0),
  variantLabelUk: z.string().trim().min(1).max(60).default("50 мл"),
  variantLabelEn: z.string().trim().min(1).max(60).default("50 ml"),
  sku: z.string().trim().min(2).max(64).optional(),
});

export async function GET() {
  const authResult = await requireAdminApi(STAFF_ROLES);
  if (!authResult.ok) return authResult.response;

  const products = await prisma.product.findMany({
    where: { deletedAt: null, categoryId: { not: "sets" } },
    include: {
      category: { include: { translations: true } },
      translations: true,
      variants: {
        where: { deletedAt: null },
        orderBy: { sortOrder: "asc" },
        include: {
          translations: true,
          inventoryLots: {
            where: { status: "active" },
            select: { currentQty: true },
          },
        },
      },
      media: {
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  const formatted = products.map((p) => {
    const trUk = p.translations.find((t) => t.locale === "uk");
    const trEn = p.translations.find((t) => t.locale === "en");
    const totalStock = p.variants.reduce(
      (sum, v) =>
        sum + v.inventoryLots.reduce((lotSum, l) => lotSum + l.currentQty, 0),
      0
    );
    const minPriceMinor = p.variants.length
      ? Math.min(...p.variants.map((v) => v.priceMinor))
      : 0;
    const hasSeoMeta = Boolean(trUk?.seoTitle?.trim() && trUk?.seoDescription?.trim());
    const hasAiGeo = Boolean(trUk?.aiSummary?.trim());

    return {
      id: p.id,
      slug: p.slug,
      categoryId: p.categoryId,
      isActive: p.isActive,
      nameUk: trUk?.name ?? p.slug,
      nameEn: trEn?.name ?? trUk?.name ?? p.slug,
      primaryImage: p.media[0] ? resolveMediaUrl(p.media[0].url) : null,
      mediaCount: p.media.length,
      variantsCount: p.variants.length,
      minPriceUah: Math.round(minPriceMinor / 100),
      totalStock,
      hasSeoMeta,
      hasAiGeo,
      noIndex: Boolean(trUk?.noIndex),
      updatedAt: p.updatedAt.toISOString(),
    };
  });

  return NextResponse.json({ products: formatted });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const existing = await prisma.product.findFirst({
    where: { OR: [{ id: data.slug }, { slug: data.slug }] },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Product with slug "${data.slug}" already exists.` },
      { status: 409 }
    );
  }

  const variantId = `${data.slug}__v0`;
  const sku =
    data.sku ||
    `SB-${data.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}-1`;
  const priceMinor = Math.round(data.priceUah * 100);

  const created = await prisma.product.create({
    data: {
      id: data.slug,
      slug: data.slug,
      categoryId: data.categoryId,
      isActive: data.isActive,
      attributes: {
        ritualStep: "treat",
        stepNumber: "03",
        badge: "new",
        rating: 5.0,
        reviews: 0,
        productType: { uk: "Догляд Sophie Bilynska", en: "Sophie Bilynska Care" },
        texture: { uk: "Натуральна ботанічна формула", en: "Botanical formula" },
        skinTypes: ["all"],
        concerns: ["hydration"],
        timeOfDay: "am-pm",
        actives: [],
      } as Prisma.InputJsonValue,
      translations: {
        create: [
          {
            locale: "uk",
            name: data.nameUk,
            shortDescription: data.shortDescriptionUk || null,
            seoTitle: data.nameUk,
            seoDescription: data.shortDescriptionUk || null,
          },
          {
            locale: "en",
            name: data.nameEn,
            shortDescription: data.shortDescriptionEn || null,
            seoTitle: data.nameEn,
            seoDescription: data.shortDescriptionEn || null,
          },
        ],
      },
      variants: {
        create: [
          {
            id: variantId,
            sku,
            isBundle: false,
            priceMinor,
            currency: "UAH",
            sortOrder: 0,
            isActive: true,
            translations: {
              create: [
                { locale: "uk", title: data.variantLabelUk },
                { locale: "en", title: data.variantLabelEn },
              ],
            },
          },
        ],
      },
    },
    include: {
      translations: true,
      variants: { include: { translations: true } },
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "product",
    objectId: created.id,
    action: "product.create",
    after: { slug: created.slug, nameUk: data.nameUk, isActive: created.isActive },
  });

  revalidateCatalogCache(created.slug);

  return NextResponse.json({ id: created.id, product: created }, { status: 201 });
}
