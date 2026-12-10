"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export interface JournalSectionDraft {
  heading: { uk: string; en: string };
  body: { uk: string; en: string };
}

export interface AdminJournalDetail {
  id: string;
  slug: string;
  isPublished: boolean;
  coverUrl: string;
  coverPreviewUrl: string;
  categoryUk: string;
  categoryEn: string;
  readTimeUk: string;
  readTimeEn: string;
  titleUk: string;
  titleEn: string;
  excerptUk: string;
  excerptEn: string;
  sections: JournalSectionDraft[];
  seoTitleUk: string;
  seoTitleEn: string;
  seoDescriptionUk: string;
  seoDescriptionEn: string;
}

export function AdminJournalEditorClient({
  initialArticle,
}: {
  initialArticle: AdminJournalDetail;
}) {
  const [draft, setDraft] = useState<AdminJournalDetail>(initialArticle);
  const [langTab, setLangTab] = useState<"uk" | "en">("uk");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleSave() {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/journal/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: draft.slug,
          isPublished: draft.isPublished,
          coverUrl: draft.coverUrl,
          categoryUk: draft.categoryUk,
          categoryEn: draft.categoryEn,
          readTimeUk: draft.readTimeUk,
          readTimeEn: draft.readTimeEn,
          titleUk: draft.titleUk,
          titleEn: draft.titleEn,
          excerptUk: draft.excerptUk,
          excerptEn: draft.excerptEn,
          sections: draft.sections,
          seoTitleUk: draft.seoTitleUk || null,
          seoTitleEn: draft.seoTitleEn || null,
          seoDescriptionUk: draft.seoDescriptionUk || null,
          seoDescriptionEn: draft.seoDescriptionEn || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося зберегти статтю");
      setNotice({
        type: "ok",
        text: "Статтю збережено та оновлено на вітрині / в sitemap.xml.",
      });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка збереження",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadCover(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/admin/journal/${draft.id}`, {
        method: "PATCH",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося завантажити фото");
      setDraft((p) => ({
        ...p,
        coverUrl: data.coverKey,
        coverPreviewUrl: data.coverUrl,
      }));
      setNotice({ type: "ok", text: "Обкладинку статті оновлено." });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка завантаження",
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/journal"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#24201C]/70 hover:text-[#12100E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад до журналу
          </Link>
          <h1 className="mt-1 text-2xl font-medium">
            {draft.titleUk || draft.slug}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/journal/${draft.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#12100E]/20 bg-[#FBF8F3] px-4 py-2 text-xs font-medium"
          >
            <span>На сайті</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase hover:bg-[#24201C] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? "Збереження…" : "Зберегти статтю"}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === "ok"
              ? "border-emerald-900/20 bg-emerald-50 text-emerald-900"
              : "border-red-900/20 bg-red-50 text-red-900"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Meta & Cover */}
      <div className="grid gap-6 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6 lg:grid-cols-3">
        <div className="space-y-3">
          <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#12100E]/10 bg-[#F5F0E8]">
            <img
              src={draft.coverPreviewUrl}
              alt={draft.titleUk}
              className="h-full w-full object-cover"
            />
          </div>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#B58E58] bg-white px-3 py-2 text-xs font-medium hover:bg-[#F5F0E8]/40">
            <Upload className="h-3.5 w-3.5 text-[#B58E58]" />
            <span>{uploading ? "Завантаження…" : "Замінити обкладинку"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={uploading}
              onChange={(e) => handleUploadCover(e.target.files?.[0])}
              className="hidden"
            />
          </label>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">URL Slug</label>
              <input
                value={draft.slug}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, slug: e.target.value.toLowerCase() }))
                }
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-xs"
              />
            </div>
            <div className="flex items-end">
              <label className="flex w-full items-center gap-2 rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.isPublished}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, isPublished: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#12100E]"
                />
                <span>Опубліковано на сайті</span>
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-[#12100E]/10 pt-4">
            <span className="text-xs font-medium text-[#24201C]/60">Мова:</span>
            {(["uk", "en"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLangTab(loc)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold uppercase ${
                  langTab === loc
                    ? "bg-[#B58E58] text-white"
                    : "border border-[#12100E]/15 bg-white"
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">
                Рубрика ({langTab.toUpperCase()})
              </label>
              <input
                value={langTab === "uk" ? draft.categoryUk : draft.categoryEn}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    ...(langTab === "uk"
                      ? { categoryUk: e.target.value }
                      : { categoryEn: e.target.value }),
                  }))
                }
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Час читання ({langTab.toUpperCase()})
              </label>
              <input
                value={langTab === "uk" ? draft.readTimeUk : draft.readTimeEn}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    ...(langTab === "uk"
                      ? { readTimeUk: e.target.value }
                      : { readTimeEn: e.target.value }),
                  }))
                }
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Заголовок ({langTab.toUpperCase()})
            </label>
            <input
              value={langTab === "uk" ? draft.titleUk : draft.titleEn}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  ...(langTab === "uk"
                    ? { titleUk: e.target.value }
                    : { titleEn: e.target.value }),
                }))
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Короткий анонс ({langTab.toUpperCase()})
            </label>
            <textarea
              rows={2}
              value={langTab === "uk" ? draft.excerptUk : draft.excerptEn}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  ...(langTab === "uk"
                    ? { excerptUk: e.target.value }
                    : { excerptEn: e.target.value }),
                }))
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-4 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium">
            Розділи статті ({langTab.toUpperCase()})
          </h2>
          <button
            type="button"
            onClick={() =>
              setDraft((p) => ({
                ...p,
                sections: [
                  ...p.sections,
                  { heading: { uk: "", en: "" }, body: { uk: "", en: "" } },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#12100E] px-3.5 py-1.5 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Додати розділ
          </button>
        </div>

        {draft.sections.map((sec, idx) => (
          <div
            key={idx}
            className="space-y-2.5 rounded-xl border border-[#12100E]/10 bg-white p-4"
          >
            <div className="flex items-center gap-2">
              <input
                value={sec.heading[langTab]}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    sections: p.sections.map((s, i) =>
                      i === idx
                        ? {
                            ...s,
                            heading: { ...s.heading, [langTab]: e.target.value },
                          }
                        : s
                    ),
                  }))
                }
                placeholder={`Підзаголовок розділу ${idx + 1} (${langTab.toUpperCase()})`}
                className="flex-1 rounded-lg border border-[#12100E]/15 px-3 py-1.5 text-sm font-medium"
              />
              {draft.sections.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      sections: p.sections.filter((_, i) => i !== idx),
                    }))
                  }
                  className="rounded-lg border border-red-900/15 p-1.5 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <textarea
              rows={4}
              value={sec.body[langTab]}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  sections: p.sections.map((s, i) =>
                    i === idx
                      ? { ...s, body: { ...s.body, [langTab]: e.target.value } }
                      : s
                  ),
                }))
              }
              placeholder={`Текст розділу (${langTab.toUpperCase()})…`}
              className="w-full rounded-lg border border-[#12100E]/15 px-3 py-2 text-sm"
            />
          </div>
        ))}
      </div>

      {/* Article SEO */}
      <div className="grid gap-4 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium">
            SEO Title ({langTab.toUpperCase()})
          </label>
          <input
            value={langTab === "uk" ? draft.seoTitleUk : draft.seoTitleEn}
            onChange={(e) =>
              setDraft((p) => ({
                ...p,
                ...(langTab === "uk"
                  ? { seoTitleUk: e.target.value }
                  : { seoTitleEn: e.target.value }),
              }))
            }
            className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium">
            SEO Description ({langTab.toUpperCase()})
          </label>
          <input
            value={
              langTab === "uk" ? draft.seoDescriptionUk : draft.seoDescriptionEn
            }
            onChange={(e) =>
              setDraft((p) => ({
                ...p,
                ...(langTab === "uk"
                  ? { seoDescriptionUk: e.target.value }
                  : { seoDescriptionEn: e.target.value }),
              }))
            }
            className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
          />
        </div>
      </div>
    </div>
  );
}
