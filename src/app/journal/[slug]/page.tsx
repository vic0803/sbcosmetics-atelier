import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JournalArticleClient } from "@/components/JournalArticleClient";
import { JOURNAL_ARTICLES } from "@/data/journal";
import {
  getPublishedJournalArticles,
  getPublishedJournalBySlug,
} from "@/lib/journal-db";
import { getSiteUrl, safeJsonLd } from "@/lib/seo-config";

export async function generateStaticParams() {
  try {
    const articles = await getPublishedJournalArticles();
    return articles.map((a) => ({ slug: a.slug }));
  } catch {
    return JOURNAL_ARTICLES.map((a) => ({ slug: a.slug }));
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedJournalBySlug(slug);
  if (!article) return { title: "Статтю не знайдено" };
  return {
    title: article.seoTitle.uk || article.title.uk,
    description: article.seoDescription.uk || article.excerpt.uk,
    openGraph: {
      type: "article",
      title: article.seoTitle.uk || article.title.uk,
      description: article.seoDescription.uk || article.excerpt.uk,
      images: [article.cover],
    },
  };
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getPublishedJournalBySlug(slug);
  if (!article) notFound();

  const siteUrl = getSiteUrl();
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title.uk,
    description: article.excerpt.uk,
    image: article.cover.startsWith("http")
      ? article.cover
      : `${siteUrl}${article.cover}`,
    datePublished: article.publishedAt,
    author: {
      "@type": "Organization",
      name: "Sophie Bilynska Cosmetics",
    },
    publisher: {
      "@type": "Organization",
      name: "Sophie Bilynska Cosmetics",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(articleLd) }}
      />
      <JournalArticleClient article={article} />
    </>
  );
}
