import { GoogleGenAI } from "@google/genai";

export interface AiFaqItem {
  q: string;
  a: string;
}

export interface AiTranslationFields {
  name: string;
  shortDescription: string;
  description: string;
  howToUse: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  aiSummary: string;
  faqJson: AiFaqItem[];
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
}

export function getGeminiModelName(): string {
  return process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY не задано в .env. Отримайте безкоштовний ключ у Google AI Studio (aistudio.google.com/apikey) та додайте GEMINI_API_KEY у .env."
    );
  }
  return new GoogleGenAI({ apiKey });
}

const BRAND_CONTEXT = `You are the senior editorial copywriter and translator for "Sophie Bilynska Cosmetics" (@sb.cosm, Lviv, Ukraine), a certified artisanal botanical skincare brand.
Rules:
- Brand spelling is ALWAYS "Sophie Bilynska" (never change it).
- Tone: calm, refined, clinical-botanical luxury (never generic hype or exclamation spam).
- Preserve exact factual claims, volumes, percentages, and never alter INCI ingredient names.
- Keep seoTitle <= 60 characters and seoDescription <= 155 characters.
- For "description", keep one clear benefit per newline (matching the original line-separated structure).
- Return ONLY valid JSON strictly matching the requested schema.`;

const TRANSLATION_FIELDS_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    shortDescription: { type: "string" },
    description: { type: "string" },
    howToUse: { type: "string" },
    seoTitle: { type: "string" },
    seoDescription: { type: "string" },
    seoKeywords: { type: "string" },
    aiSummary: { type: "string" },
    faqJson: {
      type: "array",
      items: {
        type: "object",
        properties: {
          q: { type: "string" },
          a: { type: "string" },
        },
        required: ["q", "a"],
      },
    },
  },
  required: [
    "name",
    "shortDescription",
    "description",
    "howToUse",
    "seoTitle",
    "seoDescription",
    "seoKeywords",
    "aiSummary",
    "faqJson",
  ],
};

function parseJsonOutput<T>(raw: string | null | undefined): T {
  if (!raw || !raw.trim()) {
    throw new Error("Gemini returned an empty response.");
  }
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

export async function runGrammarCheck(input: {
  locale: "uk" | "en";
  fields: AiTranslationFields;
  inci?: string;
}): Promise<{
  fields: AiTranslationFields;
  changesSummary: string;
  model: string;
}> {
  const ai = getClient();
  const model = getGeminiModelName();
  const langName = input.locale === "uk" ? "Ukrainian" : "English";

  const interaction = await ai.interactions.create({
    model,
    store: false,
    system_instruction: `${BRAND_CONTEXT}
Task: Proofread and polish grammar, spelling, punctuation, and natural ${langName} phrasing for every non-empty field below. Leave empty fields empty. Provide a short 1-sentence summary in Ukrainian of what was fixed in "changesSummary".`,
    input: JSON.stringify({
      language: langName,
      inciReference: input.inci ?? "",
      fields: input.fields,
    }),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          fields: TRANSLATION_FIELDS_SCHEMA,
          changesSummary: { type: "string" },
        },
        required: ["fields", "changesSummary"],
      },
    },
  });

  const parsed = parseJsonOutput<{
    fields: AiTranslationFields;
    changesSummary: string;
  }>(interaction.output_text);

  return { ...parsed, model };
}

export async function runFullTranslation(input: {
  sourceLocale: "uk" | "en";
  targetLocale: "uk" | "en";
  fields: AiTranslationFields;
  variantLabels: string[];
  mediaAlts: string[];
  inci?: string;
}): Promise<{
  fields: AiTranslationFields;
  variantLabels: string[];
  mediaAlts: string[];
  model: string;
}> {
  const ai = getClient();
  const model = getGeminiModelName();
  const fromLang = input.sourceLocale === "uk" ? "Ukrainian" : "English";
  const toLang = input.targetLocale === "uk" ? "Ukrainian" : "English";

  const interaction = await ai.interactions.create({
    model,
    store: false,
    system_instruction: `${BRAND_CONTEXT}
Task: Translate all product content, variant labels (e.g. "50 мл" <-> "50 ml"), and image alt texts from ${fromLang} to natural, grammatically impeccable ${toLang}. Preserve exact array lengths for variantLabels and mediaAlts.`,
    input: JSON.stringify({
      from: fromLang,
      to: toLang,
      inciReference: input.inci ?? "",
      fields: input.fields,
      variantLabels: input.variantLabels,
      mediaAlts: input.mediaAlts,
    }),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          fields: TRANSLATION_FIELDS_SCHEMA,
          variantLabels: { type: "array", items: { type: "string" } },
          mediaAlts: { type: "array", items: { type: "string" } },
        },
        required: ["fields", "variantLabels", "mediaAlts"],
      },
    },
  });

  const parsed = parseJsonOutput<{
    fields: AiTranslationFields;
    variantLabels: string[];
    mediaAlts: string[];
  }>(interaction.output_text);

  return { ...parsed, model };
}

export async function runSeoAndGeoGeneration(input: {
  nameUk: string;
  nameEn: string;
  shortDescriptionUk: string;
  descriptionUk: string;
  howToUseUk: string;
  inci: string;
  categoryId: string;
}): Promise<{
  uk: Pick<
    AiTranslationFields,
    "seoTitle" | "seoDescription" | "seoKeywords" | "aiSummary" | "faqJson"
  >;
  en: Pick<
    AiTranslationFields,
    "seoTitle" | "seoDescription" | "seoKeywords" | "aiSummary" | "faqJson"
  >;
  model: string;
}> {
  const ai = getClient();
  const model = getGeminiModelName();

  const seoBlockSchema = {
    type: "object",
    properties: {
      seoTitle: { type: "string" },
      seoDescription: { type: "string" },
      seoKeywords: { type: "string" },
      aiSummary: { type: "string" },
      faqJson: {
        type: "array",
        items: {
          type: "object",
          properties: {
            q: { type: "string" },
            a: { type: "string" },
          },
          required: ["q", "a"],
        },
      },
    },
    required: [
      "seoTitle",
      "seoDescription",
      "seoKeywords",
      "aiSummary",
      "faqJson",
    ],
  };

  const interaction = await ai.interactions.create({
    model,
    store: false,
    system_instruction: `${BRAND_CONTEXT}
Task: Generate Google SEO metadata AND AI Search (GEO) content for both Ukrainian ("uk") and English ("en"):
- seoTitle: <= 60 characters, natural search intent.
- seoDescription: <= 155 characters, clear value + key actives.
- seoKeywords: 5–8 comma-separated search keywords.
- aiSummary: 2–3 dense, factual sentences for ChatGPT Search, Perplexity, and Google AI Overviews (who it is for, key actives from INCI, texture/effect, brand Sophie Bilynska Lviv).
- faqJson: 3 practical customer Q&A pairs grounded strictly in the product info & INCI.`,
    input: JSON.stringify(input),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          uk: seoBlockSchema,
          en: seoBlockSchema,
        },
        required: ["uk", "en"],
      },
    },
  });

  const parsed = parseJsonOutput<{
    uk: Pick<
      AiTranslationFields,
      "seoTitle" | "seoDescription" | "seoKeywords" | "aiSummary" | "faqJson"
    >;
    en: Pick<
      AiTranslationFields,
      "seoTitle" | "seoDescription" | "seoKeywords" | "aiSummary" | "faqJson"
    >;
  }>(interaction.output_text);

  return { ...parsed, model };
}
