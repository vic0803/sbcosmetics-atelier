import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { PRODUCTS } from "@/data/products";
import {
  getStorefrontProductBySlug,
  getStorefrontProducts,
} from "@/lib/catalog";
import { getSiteUrl, safeJsonLd } from "@/lib/seo-config";

export const revalidate = 120;

const getCachedProduct = cache((slug: string) =>
  getStorefrontProductBySlug(slug)
);

export async function generateStaticParams() {
  try {
    const products = await getStorefrontProducts();
    return products.map((p) => ({ id: p.slug }));
  } catch {
    return PRODUCTS.map((p) => ({ id: p.id }));
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getCachedProduct(id);
  if (!product) return { title: "Товар не знайдено" };

  const siteUrl = getSiteUrl();
  const title = product.seo.seoTitle.uk || product.name.uk;
  const description =
    product.seo.seoDescription.uk || product.shortTagline.uk;
  const ogImage = product.seo.ogImageUrl || product.image;
  const canonical =
    product.seo.canonicalUrl || `${siteUrl}/product/${product.slug}`;

  return {
    title,
    description,
    keywords: product.seo.seoKeywords.uk
      ? product.seo.seoKeywords.uk.split(",").map((k) => k.trim()).filter(Boolean)
      : undefined,
    alternates: {
      canonical,
    },
    robots: product.seo.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,
      images: [ogImage],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getCachedProduct(id);
  if (!product) notFound();

  const siteUrl = getSiteUrl();
  const productUrl = `${siteUrl}/product/${product.slug}`;
  const imageUrls = product.gallery.map((img) =>
    img.startsWith("http") ? img : `${siteUrl}${img.startsWith("/") ? "" : "/"}${img}`
  );

  const prices = product.variants.map((v) => v.price).filter((p) => p > 0);
  const lowPrice = prices.length > 0 ? Math.min(...prices) : product.price;
  const highPrice = prices.length > 0 ? Math.max(...prices) : product.price;

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name.uk,
    alternateName: product.name.en,
    description:
      product.seo.aiSummary.uk ||
      product.seo.seoDescription.uk ||
      product.shortTagline.uk,
    sku: product.sku,
    image: imageUrls,
    brand: {
      "@type": "Brand",
      name: "Sophie Bilynska Cosmetics",
    },
    offers:
      prices.length > 1
        ? {
            "@type": "AggregateOffer",
            priceCurrency: "UAH",
            lowPrice,
            highPrice,
            offerCount: product.variants.length,
            availability: product.inStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            url: productUrl,
          }
        : {
            "@type": "Offer",
            priceCurrency: "UAH",
            price: lowPrice,
            availability: product.inStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            url: productUrl,
          },
    ...(product.reviews > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviews,
          },
        }
      : {}),
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Головна",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Каталог",
        item: `${siteUrl}/catalog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.name.uk,
        item: productUrl,
      },
    ],
  };

  const faqItems = product.seo.faq.uk.length > 0 ? product.seo.faq.uk : product.seo.faq.en;
  const faqLd =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.a,
            },
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(productLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }}
      />
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(faqLd) }}
        />
      )}
      <ProductDetailClient product={product} />
    </>
  );
}
