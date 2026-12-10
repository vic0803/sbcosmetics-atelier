import { NextResponse } from "next/server";
import { getStorefrontProducts } from "@/lib/catalog";
import { getPublishedJournalArticles } from "@/lib/journal-db";
import { getSiteSeoConfig, getSiteUrl } from "@/lib/seo-config";

export async function GET() {
  const [seoConfig, products, articles] = await Promise.all([
    getSiteSeoConfig(),
    getStorefrontProducts(),
    getPublishedJournalArticles(),
  ]);
  const siteUrl = getSiteUrl();

  const indexableProducts = products.filter((p) => !p.seo.noIndex);

  const lines: string[] = [
    `# ${seoConfig.siteName}`,
    "",
    `> ${seoConfig.llmsTxtIntro}`,
    "",
    "## Brand & Contact",
    `- Website: ${siteUrl}`,
    "- Location: Lviv, Ukraine",
    "- Instagram: @sb.cosm",
    "- Email: sb.cosm@gmail.com",
    "- Phone: +380 (63) 179-06-42",
    "- Hours: Mon–Fri 9:00–21:00, Sat 10:00–16:00, Sun 10:00–14:00 (EET)",
    `- Full product catalog with INCI & FAQ: ${siteUrl}/llms-full.txt`,
    "",
    "## Key Pages",
    `- [Home](${siteUrl}/): Brand overview & signature skincare rituals`,
    `- [Catalog](${siteUrl}/catalog): All face, body, hair products and ritual sets`,
    `- [Skin Quiz](${siteUrl}/quiz): Personalized 3-step skincare ritual builder`,
    `- [Atelier](${siteUrl}/atelier): Certified formulation process & ingredient philosophy`,
    `- [Journal](${siteUrl}/journal): Skin science articles by our cosmetic technologist`,
    `- [Contacts](${siteUrl}/contacts): Delivery, Nova Poshta shipping, and consultations`,
    "",
    "## Products",
    ...indexableProducts.map((p) => {
      const priceText =
        p.variants.length > 0
          ? p.variants.map((v) => `${v.label.en}: ${v.price} UAH`).join(" / ")
          : `${p.price} UAH`;
      const summary =
        p.seo.aiSummary.en ||
        p.seo.aiSummary.uk ||
        p.shortTagline.en ||
        p.shortTagline.uk;
      return `- [${p.name.en} / ${p.name.uk}](${siteUrl}/product/${p.slug}) (${priceText}) — ${summary}`;
    }),
    "",
    "## Journal Articles",
    ...articles.map(
      (a) =>
        `- [${a.title.en}](${siteUrl}/journal/${a.slug}): ${a.excerpt.en}`
    ),
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
