import crypto from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { BUNDLES } from "../src/data/bundles";
import { JOURNAL_ARTICLES } from "../src/data/journal";
import { PRODUCTS } from "../src/data/products";

// Prisma 7: every client needs a driver adapter. `npm run db:seed` runs outside Next.js,
// so load .env here (no-op when the variables are already set).
try {
  process.loadEnvFile?.(".env");
} catch {
  // .env is optional
}
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

function hashCertificateCode(code: string): string {
  return crypto
    .createHash("sha256")
    .update(code.trim().toUpperCase())
    .digest("hex");
}

function parseMeasure(labelEn: string): { volumeMl: number | null; weightG: number | null } {
  const ml = labelEn.match(/(\d+)\s*ml/i);
  if (ml) return { volumeMl: Number(ml[1]), weightG: null };
  const g = labelEn.match(/(\d+)\s*g/i);
  if (g) return { volumeMl: null, weightG: Number(g[1]) };
  return { volumeMl: null, weightG: null };
}

function makeSku(productId: string, variantIndex: number, labelEn: string): string {
  const volumeMatch = labelEn.match(/\d+/);
  const suffix = volumeMatch ? volumeMatch[0] : String(variantIndex + 1);
  return `SB-${productId.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}-${suffix}`;
}

export function makeVariantId(productId: string, variantIndex: number): string {
  return `${productId}__v${variantIndex}`;
}

async function main() {
  const manufacturedAt = new Date("2026-11-01T00:00:00.000Z");
  const expiresAt = new Date("2028-05-01T00:00:00.000Z");
  const lotCode = "SB-2026-11-A";

  // 1. Categories + UA/EN translations
  const categories = [
    { id: "face", slug: "face", sortOrder: 1, uk: "Обличчя", en: "Face" },
    { id: "body", slug: "body", sortOrder: 2, uk: "Тіло", en: "Body" },
    { id: "hair", slug: "hair", sortOrder: 3, uk: "Волосся", en: "Hair" },
    { id: "sets", slug: "sets", sortOrder: 4, uk: "Набори", en: "Ritual Sets" },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { id: cat.id },
      update: { slug: cat.slug, sortOrder: cat.sortOrder, isActive: true },
      create: { id: cat.id, slug: cat.slug, sortOrder: cat.sortOrder, isActive: true },
    });

    for (const locale of ["uk", "en"] as const) {
      await prisma.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: cat.id, locale } },
        update: { name: cat[locale] },
        create: { categoryId: cat.id, locale, name: cat[locale] },
      });
    }
  }

  // 2. Individual products, translations, variants, media, and FEFO inventory lots
  for (const product of PRODUCTS) {
    const productAttributes = {
      ritualStep: product.ritualStep,
      stepNumber: product.stepNumber,
      badge: product.badge,
      rating: product.rating,
      reviews: product.reviews,
      line: product.line ?? null,
      productType: product.productType,
      texture: product.texture,
      skinTypes: product.skinTypes,
      concerns: product.concerns,
      timeOfDay: product.amPm,
      actives: product.actives,
    };

    await prisma.product.upsert({
      where: { id: product.id },
      update: {
        categoryId: product.category,
        slug: product.id,
        inciIngredients: product.inci,
        attributes: productAttributes as unknown as object,
        isActive: true,
        deletedAt: null,
      },
      create: {
        id: product.id,
        categoryId: product.category,
        slug: product.id,
        inciIngredients: product.inci,
        attributes: productAttributes as unknown as object,
        isActive: true,
      },
    });

    for (const locale of ["uk", "en"] as const) {
      await prisma.productTranslation.upsert({
        where: { productId_locale: { productId: product.id, locale } },
        update: {
          name: product.name[locale],
          shortDescription: product.shortTagline[locale],
          description: product.benefits[locale].join("\n"),
          howToUse: product.usage[locale],
          seoTitle: product.name[locale],
          seoDescription: product.shortTagline[locale],
        },
        create: {
          productId: product.id,
          locale,
          name: product.name[locale],
          shortDescription: product.shortTagline[locale],
          description: product.benefits[locale].join("\n"),
          howToUse: product.usage[locale],
          seoTitle: product.name[locale],
          seoDescription: product.shortTagline[locale],
        },
      });
    }

    // Replace product-level gallery media idempotently
    await prisma.productMedia.deleteMany({
      where: { productId: product.id, variantId: null },
    });
    for (let m = 0; m < product.gallery.length; m++) {
      await prisma.productMedia.create({
        data: {
          productId: product.id,
          variantId: null,
          mediaType: "image",
          url: product.gallery[m],
          altUk: product.name.uk,
          altEn: product.name.en,
          sortOrder: m,
        },
      });
    }

    for (let i = 0; i < product.variants.length; i++) {
      const variant = product.variants[i];
      const variantId = makeVariantId(product.id, i);
      const sku = makeSku(product.id, i, variant.label.en);
      const priceMinor = Math.round(variant.price * 100);
      const unitCostMinor = Math.round(priceMinor * 0.35);
      const { volumeMl, weightG } = parseMeasure(variant.label.en);

      await prisma.productVariant.upsert({
        where: { id: variantId },
        update: {
          sku,
          isBundle: false,
          volumeMl,
          weightG,
          shelfLifeMonths: 18,
          priceMinor,
          currency: "UAH",
          sortOrder: i,
          isActive: true,
          deletedAt: null,
        },
        create: {
          id: variantId,
          productId: product.id,
          sku,
          isBundle: false,
          volumeMl,
          weightG,
          shelfLifeMonths: 18,
          priceMinor,
          currency: "UAH",
          sortOrder: i,
          isActive: true,
        },
      });

      for (const locale of ["uk", "en"] as const) {
        await prisma.productVariantTranslation.upsert({
          where: { variantId_locale: { variantId, locale } },
          update: { title: variant.label[locale] },
          create: { variantId, locale, title: variant.label[locale] },
        });
      }

      const lot = await prisma.inventoryLot.upsert({
        where: { variantId_lotCode: { variantId, lotCode } },
        update: {},
        create: {
          variantId,
          lotCode,
          manufacturedAt,
          expiresAt,
          initialQty: 50,
          currentQty: 50,
          unitCostMinor,
          status: "active",
        },
      });

      const existingReceipt = await prisma.inventoryLedger.findFirst({
        where: { lotId: lot.id, reason: "production_receipt" },
      });

      if (!existingReceipt) {
        await prisma.inventoryLedger.create({
          data: {
            lotId: lot.id,
            variantId,
            deltaQty: 50,
            reason: "production_receipt",
            note: `Initial seed batch ${lotCode}`,
          },
        });
      }
    }
  }

  // 3. Ritual bundles (is_bundle = true + bundle_items linking to real child SKUs)
  for (const bundle of BUNDLES) {
    const bundleVariantId = makeVariantId(bundle.id, 0);
    const sku = `SB-${bundle.id.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`;
    const priceMinor = Math.round(bundle.bundlePrice * 100);
    const compareAtPriceMinor = Math.round(bundle.originalPrice * 100);

    await prisma.product.upsert({
      where: { id: bundle.id },
      update: {
        categoryId: "sets",
        slug: bundle.id,
        isActive: true,
        deletedAt: null,
      },
      create: {
        id: bundle.id,
        categoryId: "sets",
        slug: bundle.id,
        isActive: true,
      },
    });

    for (const locale of ["uk", "en"] as const) {
      await prisma.productTranslation.upsert({
        where: { productId_locale: { productId: bundle.id, locale } },
        update: {
          name: bundle.name[locale],
          shortDescription: bundle.subtitle[locale],
          description: bundle.description[locale],
        },
        create: {
          productId: bundle.id,
          locale,
          name: bundle.name[locale],
          shortDescription: bundle.subtitle[locale],
          description: bundle.description[locale],
        },
      });
    }

    await prisma.productVariant.upsert({
      where: { id: bundleVariantId },
      update: {
        sku,
        isBundle: true,
        priceMinor,
        compareAtPriceMinor,
        currency: "UAH",
        sortOrder: 0,
        isActive: true,
        deletedAt: null,
      },
      create: {
        id: bundleVariantId,
        productId: bundle.id,
        sku,
        isBundle: true,
        priceMinor,
        compareAtPriceMinor,
        currency: "UAH",
        sortOrder: 0,
        isActive: true,
      },
    });

    for (const locale of ["uk", "en"] as const) {
      await prisma.productVariantTranslation.upsert({
        where: { variantId_locale: { variantId: bundleVariantId, locale } },
        update: { title: bundle.subtitle[locale] },
        create: { variantId: bundleVariantId, locale, title: bundle.subtitle[locale] },
      });
    }

    for (const childProductId of bundle.productIds) {
      const childVariantId = makeVariantId(childProductId, 0);
      await prisma.bundleItem.upsert({
        where: {
          bundleVariantId_childVariantId: {
            bundleVariantId,
            childVariantId,
          },
        },
        update: { quantity: 1 },
        create: {
          bundleVariantId,
          childVariantId,
          quantity: 1,
        },
      });
    }
  }

  // 4. Promo codes (matching storefront SOPHIE10 & ATELIER10)
  for (const code of ["SOPHIE10", "ATELIER10"]) {
    await prisma.promoCode.upsert({
      where: { code },
      update: { discountType: "percent", discountValue: 10, isActive: true },
      create: {
        code,
        discountType: "percent",
        discountValue: 10,
        minOrderMinor: 0,
        isActive: true,
      },
    });
  }

  // 5. Gift certificates (hashed codes + initial issue transaction)
  const certificates = [
    {
      code: "ATELIER-500",
      titleUk: "Вітальний сертифікат Atelier",
      titleEn: "Atelier Welcome Certificate",
      amountMinor: 50_000,
    },
    {
      code: "ATELIER-1000",
      titleUk: "Подарунковий сертифікат Atelier",
      titleEn: "Atelier Gift Certificate",
      amountMinor: 100_000,
    },
    {
      code: "SOPHIE-2000",
      titleUk: "Подарунковий сертифікат Signature",
      titleEn: "Signature Gift Certificate",
      amountMinor: 200_000,
    },
  ];

  for (const cert of certificates) {
    const codeHash = hashCertificateCode(cert.code);
    const codeLast4 = cert.code.slice(-4);
    const existing = await prisma.giftCertificate.findUnique({ where: { codeHash } });

    if (!existing) {
      await prisma.giftCertificate.create({
        data: {
          codeHash,
          codeLast4,
          titleUk: cert.titleUk,
          titleEn: cert.titleEn,
          initialAmountMinor: cert.amountMinor,
          balanceMinor: cert.amountMinor,
          currency: "UAH",
          status: "active",
          expiresAt: new Date("2027-12-31T23:59:59.000Z"),
          transactions: {
            create: {
              type: "issue",
              deltaMinor: cert.amountMinor,
              operationKey: `seed-issue-${cert.code}`,
            },
          },
        },
      });
    }
  }

  // 6. Global Site SEO & AI Search (GEO) configuration
  await prisma.siteSeoConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      siteName: "Sophie Bilynska Cosmetics",
      defaultTitleUk: "Sophie Bilynska Cosmetics — Натуральна ботанічна косметика",
      defaultTitleEn: "Sophie Bilynska Cosmetics — Botanical Skincare",
      defaultDescriptionUk:
        "Сертифікована натуральна косметика ручної роботи зі Львова. Створена сертифікованим технологом зі 100% еко-складників та прозорим INCI.",
      defaultDescriptionEn:
        "Certified artisanal botanical skincare crafted in small batches in Lviv, Ukraine. 100% eco-certified actives with transparent INCI.",
      defaultOgImageUrl: "/assets/editorial/campaign-giftset.jpg",
      llmsTxtIntro:
        "Sophie Bilynska Cosmetics (@sb.cosm) is a certified artisanal botanical skincare atelier based in Lviv, Ukraine. Formulas are developed by a certified cosmetic technologist using pure CO2 extracts, hyaluronic acid, and cold-pressed botanical oils in fresh small batches with full INCI transparency.",
      aiBotPolicy: {
        GPTBot: true,
        "OAI-SearchBot": true,
        PerplexityBot: true,
        ClaudeBot: true,
        "Google-Extended": true,
        "Applebot-Extended": true,
      },
      announcementEnabled: true,
      announcementUk:
        "Безкоштовна доставка Новою Поштою від 2 000 ₴ · Промокод SOPHIE10 на −10%",
      announcementEn:
        "Complimentary Nova Poshta delivery from ₴2,000 · Code SOPHIE10 for −10%",
      announcementHref: "/catalog",
    },
  });

  // 7. Journal Articles (migrated from src/data/journal.ts into PostgreSQL)
  const basePublishTime = new Date("2026-12-10T10:00:00Z").getTime();
  for (let i = 0; i < JOURNAL_ARTICLES.length; i++) {
    const article = JOURNAL_ARTICLES[i];
    const publishedAt = new Date(basePublishTime - i * 86_400_000 * 14);
    await prisma.journalArticle.upsert({
      where: { slug: article.slug },
      update: {
        coverUrl: article.cover,
        categoryUk: article.category.uk,
        categoryEn: article.category.en,
        readTimeUk: article.readTime.uk,
        readTimeEn: article.readTime.en,
        dateLabelUk: article.date.uk,
        dateLabelEn: article.date.en,
        titleUk: article.title.uk,
        titleEn: article.title.en,
        excerptUk: article.excerpt.uk,
        excerptEn: article.excerpt.en,
        sectionsJson: article.sections as unknown as object,
        featuredProductIds: article.featuredProductIds as unknown as object,
        seoTitleUk: article.title.uk,
        seoTitleEn: article.title.en,
        seoDescriptionUk: article.excerpt.uk,
        seoDescriptionEn: article.excerpt.en,
        publishedAt,
      },
      create: {
        slug: article.slug,
        isPublished: true,
        publishedAt,
        coverUrl: article.cover,
        categoryUk: article.category.uk,
        categoryEn: article.category.en,
        readTimeUk: article.readTime.uk,
        readTimeEn: article.readTime.en,
        dateLabelUk: article.date.uk,
        dateLabelEn: article.date.en,
        titleUk: article.title.uk,
        titleEn: article.title.en,
        excerptUk: article.excerpt.uk,
        excerptEn: article.excerpt.en,
        sectionsJson: article.sections as unknown as object,
        featuredProductIds: article.featuredProductIds as unknown as object,
        seoTitleUk: article.title.uk,
        seoTitleEn: article.title.en,
        seoDescriptionUk: article.excerpt.uk,
        seoDescriptionEn: article.excerpt.en,
      },
    });
  }

  console.log(
    `Seed complete: ${categories.length} categories, ${PRODUCTS.length} products, ${BUNDLES.length} bundles, ${JOURNAL_ARTICLES.length} journal articles, 2 promo codes, ${certificates.length} certificates, default SEO config.`
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
