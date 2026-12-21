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
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "@/lib/prisma";

const sectionSchema = z.object({
  heading: z.object({ uk: z.string(), en: z.string() }),
  body: z.object({ uk: z.string(), en: z.string() }),
});

const createArticleSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  isPublished: z.boolean().default(false),
  coverUrl: z
    .string()
    .trim()
    .min(1)
    .default("/assets/editorial/campaign-atelier.jpg"),
  categoryUk: z.string().trim().min(1).max(80).default("Наука шкіри"),
  categoryEn: z.string().trim().min(1).max(80).default("Skin Science"),
  readTimeUk: z.string().trim().max(40).default("4 хв читання"),
  readTimeEn: z.string().trim().max(40).default("4 min read"),
  titleUk: z.string().trim().min(2).max(240),
  titleEn: z.string().trim().min(2).max(240),
  excerptUk: z.string().trim().max(600).default(""),
  excerptEn: z.string().trim().max(600).default(""),
  sections: z.array(sectionSchema).default([]),
  featuredProductIds: z.array(z.string()).default([]),
});

export async function GET() {
  const authResult = await requireAdminApi(STAFF_ROLES);
  if (!authResult.ok) return authResult.response;

  const articles = await prisma.journalArticle.findMany({
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    articles: articles.map((a) => ({
      id: a.id,
      slug: a.slug,
      isPublished: a.isPublished,
      coverUrl: resolveMediaUrl(a.coverUrl),
      categoryUk: a.categoryUk,
      titleUk: a.titleUk,
      titleEn: a.titleEn,
      publishedAt: a.publishedAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = createArticleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const existing = await prisma.journalArticle.findUnique({
    where: { slug: data.slug },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Article with slug "${data.slug}" already exists.` },
      { status: 409 }
    );
  }

  const now = new Date();
  const created = await prisma.journalArticle.create({
    data: {
      slug: data.slug,
      isPublished: data.isPublished,
      publishedAt: now,
      coverUrl: data.coverUrl,
      categoryUk: data.categoryUk,
      categoryEn: data.categoryEn,
      readTimeUk: data.readTimeUk,
      readTimeEn: data.readTimeEn,
      dateLabelUk: now.toLocaleDateString("uk-UA", {
        month: "long",
        year: "numeric",
      }),
      dateLabelEn: now.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
      titleUk: data.titleUk,
      titleEn: data.titleEn,
      excerptUk: data.excerptUk,
      excerptEn: data.excerptEn,
      sectionsJson: data.sections as unknown as Prisma.InputJsonValue,
      featuredProductIds:
        data.featuredProductIds as unknown as Prisma.InputJsonValue,
      seoTitleUk: data.titleUk,
      seoTitleEn: data.titleEn,
      seoDescriptionUk: data.excerptUk || null,
      seoDescriptionEn: data.excerptEn || null,
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "journal_article",
    objectId: created.id,
    action: "journal.create",
    after: { slug: created.slug, isPublished: created.isPublished },
  });

  revalidateJournalCache(created.slug);

  return NextResponse.json({ id: created.id, article: created }, { status: 201 });
}
