import type { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CONTENT_ROLES,
  logAuditEvent,
  requireAdminApi,
  STAFF_ROLES,
} from "@/lib/admin-auth";
import { revalidateJournalCache } from "@/lib/journal-db";
import { getMediaStorage } from "@/lib/media-storage";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "@/lib/prisma";

const sectionSchema = z.object({
  heading: z.object({ uk: z.string(), en: z.string() }),
  body: z.object({ uk: z.string(), en: z.string() }),
});

const patchArticleSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  isPublished: z.boolean().optional(),
  coverUrl: z.string().trim().min(1).optional(),
  categoryUk: z.string().trim().min(1).max(80).optional(),
  categoryEn: z.string().trim().min(1).max(80).optional(),
  readTimeUk: z.string().trim().max(40).optional(),
  readTimeEn: z.string().trim().max(40).optional(),
  titleUk: z.string().trim().min(1).max(240).optional(),
  titleEn: z.string().trim().min(1).max(240).optional(),
  excerptUk: z.string().max(1000).optional(),
  excerptEn: z.string().max(1000).optional(),
  sections: z.array(sectionSchema).optional(),
  featuredProductIds: z.array(z.string()).optional(),
  seoTitleUk: z.string().trim().max(160).nullable().optional(),
  seoTitleEn: z.string().trim().max(160).nullable().optional(),
  seoDescriptionUk: z.string().trim().max(320).nullable().optional(),
  seoDescriptionEn: z.string().trim().max(320).nullable().optional(),
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(STAFF_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const article = await prisma.journalArticle.findFirst({
    where: UUID_RE.test(id) ? { id } : { slug: id },
  });
  if (!article) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }
  return NextResponse.json({
    article: { ...article, coverPreviewUrl: resolveMediaUrl(article.coverUrl) },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const existing = await prisma.journalArticle.findFirst({
    where: UUID_RE.test(id) ? { id } : { slug: id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing cover file" }, { status: 400 });
    }
    try {
      const uploaded = await getMediaStorage().upload({
        buffer: Buffer.from(await file.arrayBuffer()),
        contentType: file.type,
        originalName: file.name,
        folder: "journal",
      });
      await getMediaStorage().delete(existing.coverUrl);
      const updated = await prisma.journalArticle.update({
        where: { id: existing.id },
        data: { coverUrl: uploaded.key },
      });
      revalidateJournalCache(updated.slug);
      return NextResponse.json({
        coverKey: uploaded.key,
        coverUrl: resolveMediaUrl(uploaded.key),
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Upload failed" },
        { status: 400 }
      );
    }
  }

  const body = await request.json().catch(() => null);
  const parsed = patchArticleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updated = await prisma.journalArticle.update({
    where: { id: existing.id },
    data: {
      ...(data.slug !== undefined ? { slug: data.slug } : {}),
      ...(data.isPublished !== undefined
        ? { isPublished: data.isPublished }
        : {}),
      ...(data.coverUrl !== undefined ? { coverUrl: data.coverUrl } : {}),
      ...(data.categoryUk !== undefined ? { categoryUk: data.categoryUk } : {}),
      ...(data.categoryEn !== undefined ? { categoryEn: data.categoryEn } : {}),
      ...(data.readTimeUk !== undefined ? { readTimeUk: data.readTimeUk } : {}),
      ...(data.readTimeEn !== undefined ? { readTimeEn: data.readTimeEn } : {}),
      ...(data.titleUk !== undefined ? { titleUk: data.titleUk } : {}),
      ...(data.titleEn !== undefined ? { titleEn: data.titleEn } : {}),
      ...(data.excerptUk !== undefined ? { excerptUk: data.excerptUk } : {}),
      ...(data.excerptEn !== undefined ? { excerptEn: data.excerptEn } : {}),
      ...(data.sections !== undefined
        ? { sectionsJson: data.sections as unknown as Prisma.InputJsonValue }
        : {}),
      ...(data.featuredProductIds !== undefined
        ? {
            featuredProductIds:
              data.featuredProductIds as unknown as Prisma.InputJsonValue,
          }
        : {}),
      ...(data.seoTitleUk !== undefined ? { seoTitleUk: data.seoTitleUk } : {}),
      ...(data.seoTitleEn !== undefined ? { seoTitleEn: data.seoTitleEn } : {}),
      ...(data.seoDescriptionUk !== undefined
        ? { seoDescriptionUk: data.seoDescriptionUk }
        : {}),
      ...(data.seoDescriptionEn !== undefined
        ? { seoDescriptionEn: data.seoDescriptionEn }
        : {}),
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "journal_article",
    objectId: existing.id,
    action: "journal.update",
    after: { slug: updated.slug, isPublished: updated.isPublished },
  });

  revalidateJournalCache(existing.slug);
  if (updated.slug !== existing.slug) revalidateJournalCache(updated.slug);

  return NextResponse.json({ article: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const existing = await prisma.journalArticle.findFirst({
    where: UUID_RE.test(id) ? { id } : { slug: id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  await prisma.journalArticle.delete({ where: { id: existing.id } });
  await getMediaStorage().delete(existing.coverUrl);

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "journal_article",
    objectId: existing.id,
    action: "journal.delete",
    before: { slug: existing.slug },
  });

  revalidateJournalCache(existing.slug);

  return NextResponse.json({ deleted: true });
}
