import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CONTENT_ROLES,
  logAuditEvent,
  requireAdminApi,
} from "@/lib/admin-auth";
import {
  runFullTranslation,
  runGrammarCheck,
  runSeoAndGeoGeneration,
} from "@/lib/ai-content";

const faqSchema = z.object({
  q: z.string(),
  a: z.string(),
});

const fieldsSchema = z.object({
  name: z.string().default(""),
  shortDescription: z.string().default(""),
  description: z.string().default(""),
  howToUse: z.string().default(""),
  seoTitle: z.string().default(""),
  seoDescription: z.string().default(""),
  seoKeywords: z.string().default(""),
  aiSummary: z.string().default(""),
  faqJson: z.array(faqSchema).default([]),
});

const aiActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("grammar"),
    productId: z.string().optional(),
    locale: z.enum(["uk", "en"]),
    fields: fieldsSchema,
    inci: z.string().optional(),
  }),
  z.object({
    action: z.literal("translate"),
    productId: z.string().optional(),
    sourceLocale: z.enum(["uk", "en"]),
    targetLocale: z.enum(["uk", "en"]),
    fields: fieldsSchema,
    variantLabels: z.array(z.string()).default([]),
    mediaAlts: z.array(z.string()).default([]),
    inci: z.string().optional(),
  }),
  z.object({
    action: z.literal("generate_seo"),
    productId: z.string().optional(),
    nameUk: z.string(),
    nameEn: z.string(),
    shortDescriptionUk: z.string().default(""),
    descriptionUk: z.string().default(""),
    howToUseUk: z.string().default(""),
    inci: z.string().default(""),
    categoryId: z.string().default("face"),
  }),
]);

export async function POST(request: Request) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = aiActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid AI content request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    if (data.action === "grammar") {
      const result = await runGrammarCheck({
        locale: data.locale,
        fields: data.fields,
        inci: data.inci,
      });

      await logAuditEvent({
        actorId: authResult.user.id,
        objectType: "ai_content",
        objectId: data.productId || "draft",
        action: `ai.grammar_${data.locale}`,
        after: { model: result.model },
      });

      return NextResponse.json({ ok: true, ...result });
    }

    if (data.action === "translate") {
      const result = await runFullTranslation({
        sourceLocale: data.sourceLocale,
        targetLocale: data.targetLocale,
        fields: data.fields,
        variantLabels: data.variantLabels,
        mediaAlts: data.mediaAlts,
        inci: data.inci,
      });

      await logAuditEvent({
        actorId: authResult.user.id,
        objectType: "ai_content",
        objectId: data.productId || "draft",
        action: `ai.translate_${data.sourceLocale}_to_${data.targetLocale}`,
        after: { model: result.model },
      });

      return NextResponse.json({ ok: true, ...result });
    }

    const result = await runSeoAndGeoGeneration({
      nameUk: data.nameUk,
      nameEn: data.nameEn,
      shortDescriptionUk: data.shortDescriptionUk,
      descriptionUk: data.descriptionUk,
      howToUseUk: data.howToUseUk,
      inci: data.inci,
      categoryId: data.categoryId,
    });

    await logAuditEvent({
      actorId: authResult.user.id,
      objectType: "ai_content",
      objectId: data.productId || "draft",
      action: "ai.generate_seo_geo",
      after: { model: result.model },
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gemini AI request failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
