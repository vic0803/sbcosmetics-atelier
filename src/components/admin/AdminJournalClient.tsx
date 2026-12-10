"use client";

import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

export interface AdminJournalRow {
  id: string;
  slug: string;
  isPublished: boolean;
  coverUrl: string;
  categoryUk: string;
  titleUk: string;
  titleEn: string;
  publishedAt: string;
}

function toSlug(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function AdminJournalClient({
  initialArticles,
}: {
  initialArticles: AdminJournalRow[];
}) {
  const router = useRouter();
  const [showNew, setShowNew] = useState(false);
  const [titleUk, setTitleUk] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryUk, setCategoryUk] = useState("Наука шкіри");
  const [categoryEn, setCategoryEn] = useState("Skin Science");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim() || toSlug(titleEn),
          titleUk: titleUk.trim(),
          titleEn: titleEn.trim(),
          categoryUk: categoryUk.trim(),
          categoryEn: categoryEn.trim(),
          isPublished: false,
          sections: [
            {
              heading: { uk: "Вступ", en: "Introduction" },
              body: { uk: "", en: "" },
            },
          ],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося створити статтю");
      router.push(`/admin/journal/${data.id}`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Помилка створення");
      setBusy(false);
    }
  }

  async function handleToggle(row: AdminJournalRow) {
    setBusy(true);
    try {
      await fetch(`/api/admin/journal/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !row.isPublished }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(row: AdminJournalRow) {
    if (!window.confirm(`Видалити статтю «${row.titleUk}»?`)) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/journal/${row.id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
            Редакційний контент і SEO-трафік
          </p>
          <h1 className="mt-1 text-2xl font-medium">Журнал / Блог ательє</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase hover:bg-[#24201C]"
        >
          <Plus className="h-4 w-4" />
          <span>{showNew ? "Закрити" : "Нова стаття"}</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-red-900/20 bg-red-50 px-4 py-3 text-sm text-red-900">
          {notice}
        </div>
      )}

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-[#B58E58]/40 bg-[#FBF8F3] p-6"
        >
          <h2 className="text-base font-medium">Нова стаття журналу</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">
                Заголовок (UK) *
              </label>
              <input
                required
                value={titleUk}
                onChange={(e) => setTitleUk(e.target.value)}
                placeholder="Як обрати сироватку на зиму"
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Title (EN) *
              </label>
              <input
                required
                value={titleEn}
                onChange={(e) => {
                  setTitleEn(e.target.value);
                  if (!slug) setSlug(toSlug(e.target.value));
                }}
                placeholder="How to Choose a Winter Hydrating Serum"
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">
                URL Slug *
              </label>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(toSlug(e.target.value))}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Рубрика (UK)
              </label>
              <input
                value={categoryUk}
                onChange={(e) => setCategoryUk(e.target.value)}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Category (EN)
              </label>
              <input
                value={categoryEn}
                onChange={(e) => setCategoryEn(e.target.value)}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-[#12100E] px-5 py-2 text-xs font-medium text-white uppercase disabled:opacity-50"
            >
              {busy ? "Створення…" : "Створити та редагувати"}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {initialArticles.map((article) => (
          <div
            key={article.id}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3]"
          >
            <div className="flex gap-4 p-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F5F0E8]">
                <img
                  src={article.coverUrl}
                  alt={article.titleUk}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-semibold tracking-wider text-[#B58E58] uppercase">
                  {article.categoryUk}
                </span>
                <Link
                  href={`/admin/journal/${article.id}`}
                  className="mt-0.5 line-clamp-2 block text-sm font-medium text-[#12100E] hover:text-[#B58E58]"
                >
                  {article.titleUk}
                </Link>
                <p className="mt-1 truncate font-mono text-[11px] text-[#24201C]/50">
                  /journal/{article.slug}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#12100E]/10 bg-white/60 px-4 py-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleToggle(article)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  article.isPublished
                    ? "bg-emerald-900/10 text-emerald-900"
                    : "bg-[#12100E]/10 text-[#24201C]/70"
                }`}
              >
                {article.isPublished ? (
                  <>
                    <Eye className="h-3 w-3" /> Опубліковано
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3 w-3" /> Чернетка
                  </>
                )}
              </button>

              <div className="flex items-center gap-1.5">
                <Link
                  href={`/journal/${article.slug}`}
                  target="_blank"
                  className="rounded-lg border border-[#12100E]/15 bg-white p-1.5 text-[#24201C]/70 hover:text-[#12100E]"
                  title="Відкрити на сайті"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/admin/journal/${article.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#12100E]/15 bg-white px-2.5 py-1 text-xs font-medium hover:border-[#B58E58]"
                >
                  <Pencil className="h-3 w-3" /> Редагувати
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(article)}
                  className="rounded-lg border border-red-900/15 bg-white p-1.5 text-red-700 hover:bg-red-50"
                  title="Видалити"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
