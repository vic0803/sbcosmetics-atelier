"use client";

import { ArrowLeft } from "lucide-react";
import { BoutiqueBagIcon } from "@/components/icons/BoutiqueBagIcon";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import type { JournalArticle } from "@/data/journal";
import { Price } from "./Price";
import { imageSrcSet } from "@/lib/responsive-image";

export function JournalArticleClient({ article }: { article: JournalArticle }) {
  const { lang, t, addProductToCart, resolveProduct } = useStore();
  const featuredProducts = article.featuredProductIds
    .map(resolveProduct)
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <article
      data-header-theme="parchment"
      className="min-h-[100dvh] bg-parchment sb-page-top-breadcrumb pb-24 lg:pb-28"
    >
      <div className="mx-auto max-w-[1040px] wrap-anywhere px-5 sm:px-8 lg:px-12">
        {/* Top Back Link + Category Meta */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <Link
            href="/journal"
            className="group inline-flex items-center gap-2 sb-label font-semibold tracking-[0.16em] text-ink uppercase transition-colors hover:text-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-[var(--motion-medium)] group-hover:-translate-x-1" />
            <span>{t("home.journalAll")}</span>
          </Link>

          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 sb-meta font-semibold tracking-[0.14em] uppercase tabular-nums">
            <span className="text-accent">{article.category[lang]}</span>
            <span className="text-line-strong" aria-hidden="true">·</span>
            <span className="text-muted">{article.date[lang]}</span>
            <span className="text-line-strong" aria-hidden="true">·</span>
            <span className="text-muted">{article.readTime[lang]}</span>
          </div>
        </div>

        {/* Editorial Headline + Excerpt */}
        <header className="mt-8 sm:mt-10">
          <h1 lang={lang} className="sb-page-title font-bold text-ink uppercase wrap-anywhere hyphens-auto">
            {article.title[lang]}
          </h1>
          <p className="mt-5 max-w-[66ch] text-(length:--sb-font-lead) leading-relaxed text-muted">
            {article.excerpt[lang]}
          </p>
        </header>

        {/* Sharp Full-Width Editorial Cover */}
        <div className="mt-8 overflow-hidden rounded-none bg-paper sm:mt-10">
          <img
            src={article.cover}
            srcSet={imageSrcSet(article.cover)}
            sizes="(min-width: 1024px) 66vw, 92vw"
            alt={article.title[lang]}
            className="aspect-[16/9] w-full object-cover"
          />
        </div>

        {/* Reading Column */}
        <div className="mx-auto mt-12 max-w-[66ch] divide-y divide-line sm:mt-14">
          {article.sections.map((sec, idx) => (
            <section key={sec.heading.uk} className="py-8 first:pt-0 last:pb-0">
              <p className="eyebrow text-accent tabular-nums">
                {String(idx + 1).padStart(2, "0")}
              </p>
              <h2 lang={lang} className="mt-2 font-display text-(length:--sb-font-card-title) leading-[1.15] font-bold tracking-[-0.015em] text-ink uppercase wrap-anywhere hyphens-auto sm:text-(length:--sb-font-subsection-title)">
                {sec.heading[lang]}
              </h2>
              <p className="mt-4 text-(length:--sb-font-lead) leading-[1.8] text-ink/82">
                {sec.body[lang]}
              </p>
            </section>
          ))}
        </div>

        {/* Inline Shoppable Products Mentioned in Article */}
        {featuredProducts.length > 0 && (
          <div className="mt-16 border-t border-line pt-12 sm:mt-20">
            <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
              <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
              <span>
                {lang === "uk" ? "Формули зі статті" : "Formulas Mentioned"}
              </span>
            </p>
            <div className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2">
              {featuredProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex min-w-0 items-center gap-3 rounded-none bg-surface p-3 transition-colors hover:bg-parchment min-[390px]:gap-5 min-[390px]:p-5"
                >
                  <Link
                    href={`/product/${p.id}`}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-none bg-paper min-[390px]:h-28 min-[390px]:w-24"
                  >
                    <img
                      src={p.image}
                      srcSet={imageSrcSet(p.image)}
                      sizes="96px"
                      alt={p.name[lang]}
                      className="h-full w-full object-cover transition-transform duration-[var(--motion-showcase)] hover:scale-105"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${p.id}`}
                      lang={lang}
                      className="block font-display text-(length:--sb-font-lead) leading-tight font-bold tracking-[-0.01em] text-ink uppercase wrap-anywhere hyphens-auto transition-colors hover:text-accent"
                    >
                      {p.line ? p.line[lang] : p.name[lang]}
                    </Link>
                    <p className="mt-1.5 sb-body font-semibold text-ink tabular-nums">
                      <Price value={p.price} lang={lang} />
                    </p>
                    <button
                      type="button"
                      onClick={() => addProductToCart(p.id, 1, 0)}
                      className="btn-tactile mt-3.5 inline-flex max-w-full min-h-[44px] items-center gap-2 bg-ink px-2.5 py-2 sb-meta font-bold tracking-[0.12em] text-pearl uppercase hover:bg-aqua hover:text-ink min-[390px]:px-4"
                    >
                      <BoutiqueBagIcon className="h-3.5 w-3.5" />
                      <span>{t("common.addToCart")}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
