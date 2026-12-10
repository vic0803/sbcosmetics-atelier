import { NextResponse } from "next/server";
import { getStorefrontProducts } from "@/lib/catalog";
import { getSiteSeoConfig, getSiteUrl } from "@/lib/seo-config";

export async function GET() {
  const [seoConfig, products] = await Promise.all([
    getSiteSeoConfig(),
    getStorefrontProducts(),
  ]);
  const siteUrl = getSiteUrl();
  const indexableProducts = products.filter((p) => !p.seo.noIndex);

  const sections: string[] = [
    `# ${seoConfig.siteName} — Full Structured Catalog for AI Search`,
    "",
    seoConfig.llmsTxtIntro,
    "",
    `Canonical domain: ${siteUrl}`,
    "Currency: UAH (Ukrainian Hryvnia). Delivery across Ukraine via Nova Poshta.",
    "",
    "---",
    "",
  ];

  for (const p of indexableProducts) {
    sections.push(`## ${p.name.en} (${p.name.uk})`);
    sections.push(`- URL: ${siteUrl}/product/${p.slug}`);
    sections.push(`- Category: ${p.category} | Ritual Step: ${p.ritualStep}`);
    sections.push(`- Availability: ${p.inStock ? "In Stock" : "Out of Stock"}`);
    if (p.variants.length > 0) {
      sections.push(
        `- Variants & Prices: ${p.variants
          .map((v) => `${v.label.en} (${v.label.uk}) — ${v.price} UAH`)
          .join("; ")}`
      );
    }
    if (p.skinTypes.length > 0) {
      sections.push(`- Suitable Skin Types: ${p.skinTypes.join(", ")}`);
    }
    if (p.seo.aiSummary.en || p.seo.aiSummary.uk) {
      sections.push(
        `- AI Factual Summary: ${p.seo.aiSummary.en || p.seo.aiSummary.uk}`
      );
    } else if (p.shortTagline.en) {
      sections.push(`- Summary: ${p.shortTagline.en}`);
    }
    if (p.benefits.en.length > 0) {
      sections.push(`- Key Benefits: ${p.benefits.en.join(" · ")}`);
    }
    if (p.usage.en || p.usage.uk) {
      sections.push(`- How to Use: ${p.usage.en || p.usage.uk}`);
    }
    if (p.inci) {
      sections.push(`- Full INCI: ${p.inci}`);
    }
    const faqs = p.seo.faq.uk.length > 0 ? p.seo.faq.uk : p.seo.faq.en;
    if (faqs.length > 0) {
      sections.push("- FAQ:");
      for (const item of faqs) {
        sections.push(`  - Q: ${item.q}`);
        sections.push(`    A: ${item.a}`);
      }
    }
    sections.push("");
  }

  return new NextResponse(sections.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
