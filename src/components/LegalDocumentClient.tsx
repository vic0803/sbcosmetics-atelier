"use client";

import { ArrowLeft, Cookie } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { useStore } from "@/context/StoreContext";
import { openCookieSettings } from "@/lib/cookie-consent";

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalLocaleDoc {
  eyebrow: string;
  title: string;
  meta: string;
  note?: string;
  sections: LegalSection[];
}

export function LegalDocumentClient({
  uk,
  en,
  relatedHref,
  relatedLabelUk,
  relatedLabelEn,
  showCookieButton = false,
}: {
  uk: LegalLocaleDoc;
  en: LegalLocaleDoc;
  relatedHref: string;
  relatedLabelUk: string;
  relatedLabelEn: string;
  showCookieButton?: boolean;
}) {
  const { lang } = useStore();
  const doc = lang === "uk" ? uk : en;

  return (
    <article
      data-header-theme="parchment"
      className="min-h-screen bg-parchment sb-page-top pb-24 text-ink"
    >
      <div className="sb-container-reading">
        <Link
          href="/catalog"
          className="inline-flex min-h-[24px] items-center gap-2 sb-meta font-semibold tracking-[0.12em] text-muted uppercase transition-colors duration-[var(--motion-fast)] hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>{lang === "uk" ? "До каталогу" : "Back to Catalog"}</span>
        </Link>

        <header className="mt-6 border-b border-line pb-8">
          <p className="sb-eyebrow text-accent">{doc.eyebrow}</p>
          <h1 lang={lang} className="mt-[var(--sb-heading-gap)] sb-page-title font-bold text-ink uppercase wrap-anywhere hyphens-auto">
            {doc.title}
          </h1>
          <p className="mt-4 sb-meta text-muted">{doc.meta}</p>
          {doc.note ? (
            <p className="mt-4 border-l-2 border-accent bg-paper px-4 py-3 sb-body-secondary text-ink-soft">
              {doc.note}
            </p>
          ) : null}
        </header>

        <div className="divide-y divide-line">
          {doc.sections.map((section) => (
            <section key={section.heading} className="py-8">
              <h2 className="sb-subsection-title font-bold text-ink">
                {section.heading}
              </h2>
              {section.paragraphs?.map((p, idx) => (
                <p key={idx} className="mt-4 sb-body text-ink-soft">
                  {p}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 ? (
                <ul className="mt-4 space-y-2.5 pl-5 sb-body text-ink-soft list-disc">
                  {section.bullets.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
          <Link
            href={relatedHref}
            className="inline-flex min-h-[24px] items-center sb-label font-semibold tracking-[0.12em] text-accent uppercase underline-offset-4 hover:underline"
          >
            {lang === "uk" ? relatedLabelUk : relatedLabelEn}
          </Link>

          {showCookieButton ? (
            <Button
              variant="secondary"
              size="sm"
              iconLeft={Cookie}
              onClick={openCookieSettings}
            >
              {lang === "uk" ? "Налаштування cookies" : "Cookie Settings"}
            </Button>
          ) : null}
        </footer>
      </div>
    </article>
  );
}
