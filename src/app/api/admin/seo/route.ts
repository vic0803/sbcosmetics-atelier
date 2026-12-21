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
import {
  AI_BOT_NAMES,
  DEFAULT_SITE_SEO,
  getSiteSeoConfig,
  isSafeHref,
} from "@/lib/seo-config";

const aiBotPolicySchema = z.object(
  Object.fromEntries(AI_BOT_NAMES.map((bot) => [bot, z.boolean()])) as Record<
    (typeof AI_BOT_NAMES)[number],
    z.ZodBoolean
  >
);

const updateSeoSchema = z.object({
  siteName: z.string().trim().min(2).max(120),
  defaultTitleUk: z.string().trim().min(2).max(160),
  defaultTitleEn: z.string().trim().min(2).max(160),
  defaultDescriptionUk: z.string().trim().min(2).max(320),
  defaultDescriptionEn: z.string().trim().min(2).max(320),
  defaultOgImageUrl: z.string().trim().max(500).nullable().optional(),
  llmsTxtIntro: z.string().max(4000).nullable().optional(),
  aiBotPolicy: aiBotPolicySchema,
  announcement: z
    .object({
      enabled: z.boolean(),
      textUk: z.string().trim().max(220),
      textEn: z.string().trim().max(220),
      href: z
        .string()
        .trim()
        .max(300)
        .refine((v) => isSafeHref(v), "Invalid URL scheme")
        .nullable()
        .optional(),
    })
    .optional(),
});

export async function GET() {
  const authResult = await requireAdminApi(STAFF_ROLES);
  if (!authResult.ok) return authResult.response;

  const config = await getSiteSeoConfig();
  return NextResponse.json({ config });
}

export async function PATCH(request: Request) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = updateSeoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const saved = await prisma.siteSeoConfig.upsert({
    where: { id: "default" },
    update: {
      siteName: data.siteName,
      defaultTitleUk: data.defaultTitleUk,
      defaultTitleEn: data.defaultTitleEn,
      defaultDescriptionUk: data.defaultDescriptionUk,
      defaultDescriptionEn: data.defaultDescriptionEn,
      defaultOgImageUrl:
        data.defaultOgImageUrl || DEFAULT_SITE_SEO.defaultOgImageUrl,
      llmsTxtIntro: data.llmsTxtIntro ?? null,
      aiBotPolicy: data.aiBotPolicy as Prisma.InputJsonValue,
      ...(data.announcement
        ? {
            announcementEnabled: data.announcement.enabled,
            announcementUk: data.announcement.textUk || null,
            announcementEn: data.announcement.textEn || null,
            announcementHref: data.announcement.href || null,
          }
        : {}),
    },
    create: {
      id: "default",
      siteName: data.siteName,
      defaultTitleUk: data.defaultTitleUk,
      defaultTitleEn: data.defaultTitleEn,
      defaultDescriptionUk: data.defaultDescriptionUk,
      defaultDescriptionEn: data.defaultDescriptionEn,
      defaultOgImageUrl:
        data.defaultOgImageUrl || DEFAULT_SITE_SEO.defaultOgImageUrl,
      llmsTxtIntro: data.llmsTxtIntro ?? null,
      aiBotPolicy: data.aiBotPolicy as Prisma.InputJsonValue,
      announcementEnabled: data.announcement?.enabled ?? true,
      announcementUk:
        data.announcement?.textUk ?? DEFAULT_SITE_SEO.announcement.textUk,
      announcementEn:
        data.announcement?.textEn ?? DEFAULT_SITE_SEO.announcement.textEn,
      announcementHref: data.announcement?.href ?? null,
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "site_seo_config",
    objectId: "default",
    action: "seo.update",
    after: {
      siteName: saved.siteName,
      aiBotPolicy: data.aiBotPolicy,
    },
  });

  revalidateCatalogCache();

  return NextResponse.json({
    config: {
      id: saved.id,
      siteName: saved.siteName,
      defaultTitleUk: saved.defaultTitleUk,
      defaultTitleEn: saved.defaultTitleEn,
      defaultDescriptionUk: saved.defaultDescriptionUk,
      defaultDescriptionEn: saved.defaultDescriptionEn,
      defaultOgImageUrl:
        saved.defaultOgImageUrl ?? DEFAULT_SITE_SEO.defaultOgImageUrl,
      llmsTxtIntro: saved.llmsTxtIntro ?? "",
      aiBotPolicy: data.aiBotPolicy,
      announcement: {
        enabled: saved.announcementEnabled,
        textUk: saved.announcementUk ?? "",
        textEn: saved.announcementEn ?? "",
        href: saved.announcementHref ?? null,
      },
      updatedAt: saved.updatedAt.toISOString(),
    },
  });
}
