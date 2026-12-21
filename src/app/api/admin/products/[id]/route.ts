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
import { prisma } from "@/lib/prisma";

const faqItemSchema = z.object({
  q: z.string().trim().min(1).max(300),
  a: z.string().trim().min(1).max(2000),
});

const translationPatchSchema = z.object({
  name: z.string().trim().min(1).max(200),
  shortDescription: z.string().trim().max(600).nullable().optional(),
  description: z.string().max(10000).nullable().optional(),
  howToUse: z.string().max(4000).nullable().optional(),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  seoKeywords: z.string().trim().max(400).nullable().optional(),
  ogImageUrl: z.string().trim().max(500).nullable().optional(),
  canonicalUrl: z.string().trim().max(500).nullable().optional(),
  noIndex: z.boolean().optional(),
  aiSummary: z.string().max(2500).nullable().optional(),
  faqJson: z.array(faqItemSchema).optional(),
});

const variantPatchSchema = z.object({
  id: z.string().trim().min(1).optional(),
  sku: z.string().trim().min(1).max(80),
  titleUk: z.string().trim().min(1).max(80),
  titleEn: z.string().trim().min(1).max(80),
  volumeMl: z.number().int().positive().nullable().optional(),
  weightG: z.number().int().positive().nullable().optional(),
  priceUah: z.number().min(0),
  compareAtPriceUah: z.number().min(0).nullable().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

const updateProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  categoryId: z.enum(["face", "body", "hair", "sets"]).optional(),
  inciIngredients: z.string().max(5000).nullable().optional(),
  isActive: z.boolean().optional(),
  attributes: z.record(z.string(), z.unknown()).optional(),
  translations: z
    .object({
      uk: translationPatchSchema,
      en: translationPatchSchema,
    })
    .optional(),
  variants: z.array(variantPatchSchema).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(STAFF_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const product = await prisma.product.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id }, { slug: id }],
    },
    include: {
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
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ product });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const existing = await prisma.product.findFirst({
    where: { deletedAt: null, OR: [{ id }, { slug: id }] },
    include: {
      translations: true,
      variants: { where: { deletedAt: null } },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  if (data.slug && data.slug !== existing.slug) {
    const slugConflict = await prisma.product.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });
    if (slugConflict && slugConflict.id !== existing.id) {
      return NextResponse.json(
        { error: `Slug "${data.slug}" is already used by another product.` },
        { status: 409 }
      );
    }
  }

  const mergedAttributes = data.attributes
    ? ({
        ...((existing.attributes && typeof existing.attributes === "object"
          ? existing.attributes
          : {}) as Record<string, unknown>),
        ...data.attributes,
      } as Prisma.InputJsonValue)
    : undefined;

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: existing.id },
      data: {
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.inciIngredients !== undefined
          ? { inciIngredients: data.inciIngredients }
          : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(mergedAttributes !== undefined ? { attributes: mergedAttributes } : {}),
      },
    });

    if (data.translations) {
      for (const locale of ["uk", "en"] as const) {
        const tr = data.translations[locale];
        await tx.productTranslation.upsert({
          where: { productId_locale: { productId: existing.id, locale } },
          update: {
            name: tr.name,
            shortDescription: tr.shortDescription ?? null,
            description: tr.description ?? null,
            howToUse: tr.howToUse ?? null,
            seoTitle: tr.seoTitle ?? null,
            seoDescription: tr.seoDescription ?? null,
            seoKeywords: tr.seoKeywords ?? null,
            ogImageUrl: tr.ogImageUrl ?? null,
            canonicalUrl: tr.canonicalUrl ?? null,
            noIndex: tr.noIndex ?? false,
            aiSummary: tr.aiSummary ?? null,
            faqJson:
              tr.faqJson !== undefined
                ? (tr.faqJson as Prisma.InputJsonValue)
                : undefined,
          },
          create: {
            productId: existing.id,
            locale,
            name: tr.name,
            shortDescription: tr.shortDescription ?? null,
            description: tr.description ?? null,
            howToUse: tr.howToUse ?? null,
            seoTitle: tr.seoTitle ?? null,
            seoDescription: tr.seoDescription ?? null,
            seoKeywords: tr.seoKeywords ?? null,
            ogImageUrl: tr.ogImageUrl ?? null,
            canonicalUrl: tr.canonicalUrl ?? null,
            noIndex: tr.noIndex ?? false,
            aiSummary: tr.aiSummary ?? null,
            faqJson: (tr.faqJson ?? []) as Prisma.InputJsonValue,
          },
        });
      }
    }

    if (data.variants) {
      const keptIds = new Set<string>();
      for (let i = 0; i < data.variants.length; i++) {
        const v = data.variants[i];
        const variantId = v.id || `${existing.id}__v${Date.now()}_${i}`;
        keptIds.add(variantId);

        const priceMinor = Math.round(v.priceUah * 100);
        const compareAtPriceMinor =
          v.compareAtPriceUah != null ? Math.round(v.compareAtPriceUah * 100) : null;

        await tx.productVariant.upsert({
          where: { id: variantId },
          update: {
            sku: v.sku,
            volumeMl: v.volumeMl ?? null,
            weightG: v.weightG ?? null,
            priceMinor,
            compareAtPriceMinor,
            isActive: v.isActive,
            sortOrder: v.sortOrder ?? i,
            deletedAt: null,
          },
          create: {
            id: variantId,
            productId: existing.id,
            sku: v.sku,
            isBundle: false,
            volumeMl: v.volumeMl ?? null,
            weightG: v.weightG ?? null,
            priceMinor,
            compareAtPriceMinor,
            currency: "UAH",
            isActive: v.isActive,
            sortOrder: v.sortOrder ?? i,
          },
        });

        for (const locale of ["uk", "en"] as const) {
          const title = locale === "uk" ? v.titleUk : v.titleEn;
          await tx.productVariantTranslation.upsert({
            where: { variantId_locale: { variantId, locale } },
            update: { title },
            create: { variantId, locale, title },
          });
        }
      }

      // Soft-delete variants removed in the editor (preserves historical order snapshots)
      const removedIds = existing.variants
        .map((v) => v.id)
        .filter((vid) => !keptIds.has(vid));

      if (removedIds.length > 0) {
        await tx.productVariant.updateMany({
          where: { id: { in: removedIds } },
          data: { isActive: false, deletedAt: new Date() },
        });
      }
    }
  });

  const updated = await prisma.product.findUnique({
    where: { id: existing.id },
    include: {
      translations: true,
      variants: {
        where: { deletedAt: null },
        orderBy: { sortOrder: "asc" },
        include: { translations: true },
      },
      media: { orderBy: { sortOrder: "asc" } },
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "product",
    objectId: existing.id,
    action: "product.update",
    before: { slug: existing.slug, isActive: existing.isActive },
    after: { slug: updated?.slug, isActive: updated?.isActive },
  });

  revalidateCatalogCache(existing.slug);
  if (updated?.slug && updated.slug !== existing.slug) {
    revalidateCatalogCache(updated.slug);
  }

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const existing = await prisma.product.findFirst({
    where: { deletedAt: null, OR: [{ id }, { slug: id }] },
    select: { id: true, slug: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  await prisma.product.update({
    where: { id: existing.id },
    data: { isActive: false, deletedAt: new Date() },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "product",
    objectId: existing.id,
    action: "product.soft_delete",
    before: { slug: existing.slug, isActive: true },
    after: { isActive: false, deleted: true },
  });

  revalidateCatalogCache(existing.slug);

  return NextResponse.json({ deleted: true, id: existing.id });
}
