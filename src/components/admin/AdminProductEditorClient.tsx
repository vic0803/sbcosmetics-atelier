"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Globe,
  ImageIcon,
  Languages,
  Layers,
  Plus,
  Save,
  Sparkles,
  SpellCheck,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export interface FaqRow {
  q: string;
  a: string;
}

export interface TranslationDraft {
  name: string;
  shortDescription: string;
  description: string;
  howToUse: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  ogImageUrl: string;
  canonicalUrl: string;
  noIndex: boolean;
  aiSummary: string;
  faqJson: FaqRow[];
}

export interface VariantDraft {
  id?: string;
  sku: string;
  titleUk: string;
  titleEn: string;
  volumeMl: number | null;
  weightG: number | null;
  priceUah: number;
  compareAtPriceUah: number | null;
  isActive: boolean;
  sortOrder: number;
}

export interface MediaDraft {
  id: string;
  url: string;
  altUk: string;
  altEn: string;
  sortOrder: number;
}

export interface AdminProductDetail {
  id: string;
  slug: string;
  categoryId: string;
  inciIngredients: string;
  isActive: boolean;
  badge: "bestseller" | "new" | null;
  ritualStep: string;
  timeOfDay: "am-pm" | "am" | "pm";
  translations: {
    uk: TranslationDraft;
    en: TranslationDraft;
  };
  variants: VariantDraft[];
  media: MediaDraft[];
}

type EditorTab = "content" | "variants" | "media" | "seo";

export function AdminProductEditorClient({
  initialProduct,
}: {
  initialProduct: AdminProductDetail;
}) {
  const [tab, setTab] = useState<EditorTab>("content");
  const [langTab, setLangTab] = useState<"uk" | "en">("uk");
  const [draft, setDraft] = useState<AdminProductDetail>(initialProduct);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const activeTr = draft.translations[langTab];
  const otherLang: "uk" | "en" = langTab === "uk" ? "en" : "uk";

  async function handleAiGrammar() {
    setAiBusy("grammar");
    setNotice(null);
    try {
      const res = await fetch("/api/admin/ai/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grammar",
          productId: draft.id,
          locale: langTab,
          inci: draft.inciIngredients,
          fields: {
            name: activeTr.name,
            shortDescription: activeTr.shortDescription,
            description: activeTr.description,
            howToUse: activeTr.howToUse,
            seoTitle: activeTr.seoTitle,
            seoDescription: activeTr.seoDescription,
            seoKeywords: activeTr.seoKeywords,
            aiSummary: activeTr.aiSummary,
            faqJson: activeTr.faqJson,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Помилка AI-перевірки");
      updateTr(data.fields);
      setNotice({
        type: "ok",
        text: `Граматику (${langTab.toUpperCase()}) перевірено (${data.model}): ${data.changesSummary} Натисніть «Зберегти зміни», щоб зафіксувати.`,
      });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка AI",
      });
    } finally {
      setAiBusy(null);
    }
  }

  async function handleAiTranslate() {
    setAiBusy("translate");
    setNotice(null);
    try {
      const res = await fetch("/api/admin/ai/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "translate",
          productId: draft.id,
          sourceLocale: langTab,
          targetLocale: otherLang,
          inci: draft.inciIngredients,
          fields: {
            name: activeTr.name,
            shortDescription: activeTr.shortDescription,
            description: activeTr.description,
            howToUse: activeTr.howToUse,
            seoTitle: activeTr.seoTitle,
            seoDescription: activeTr.seoDescription,
            seoKeywords: activeTr.seoKeywords,
            aiSummary: activeTr.aiSummary,
            faqJson: activeTr.faqJson,
          },
          variantLabels: draft.variants.map((v) =>
            langTab === "uk" ? v.titleUk : v.titleEn
          ),
          mediaAlts: draft.media.map((m) =>
            langTab === "uk" ? m.altUk : m.altEn
          ),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Помилка AI-перекладу");

      setDraft((prev) => ({
        ...prev,
        translations: {
          ...prev.translations,
          [otherLang]: {
            ...prev.translations[otherLang],
            ...data.fields,
          },
        },
        variants: prev.variants.map((v, idx) => ({
          ...v,
          ...(otherLang === "en" && data.variantLabels?.[idx]
            ? { titleEn: data.variantLabels[idx] }
            : {}),
          ...(otherLang === "uk" && data.variantLabels?.[idx]
            ? { titleUk: data.variantLabels[idx] }
            : {}),
        })),
        media: prev.media.map((m, idx) => ({
          ...m,
          ...(otherLang === "en" && data.mediaAlts?.[idx]
            ? { altEn: data.mediaAlts[idx] }
            : {}),
          ...(otherLang === "uk" && data.mediaAlts?.[idx]
            ? { altUk: data.mediaAlts[idx] }
            : {}),
        })),
      }));
      setLangTab(otherLang);
      setNotice({
        type: "ok",
        text: `Весь контент, SEO, FAQ, варіанти та alt-тексти перекладено (${langTab.toUpperCase()} → ${otherLang.toUpperCase()}) з перевіркою граматики (${data.model}). Перевірте та натисніть «Зберегти зміни».`,
      });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка перекладу",
      });
    } finally {
      setAiBusy(null);
    }
  }

  async function handleAiGenerateSeo() {
    setAiBusy("seo");
    setNotice(null);
    try {
      const res = await fetch("/api/admin/ai/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_seo",
          productId: draft.id,
          nameUk: draft.translations.uk.name,
          nameEn: draft.translations.en.name || draft.translations.uk.name,
          shortDescriptionUk: draft.translations.uk.shortDescription,
          descriptionUk: draft.translations.uk.description,
          howToUseUk: draft.translations.uk.howToUse,
          inci: draft.inciIngredients,
          categoryId: draft.categoryId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Помилка генерації SEO");

      setDraft((prev) => ({
        ...prev,
        translations: {
          uk: { ...prev.translations.uk, ...data.uk },
          en: { ...prev.translations.en, ...data.en },
        },
      }));
      setTab("seo");
      setNotice({
        type: "ok",
        text: `SEO-теги, AI-резюме та 3 питання FAQ згенеровано для UK та EN (${data.model}). Перевірте у вкладці SEO та збережіть.`,
      });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка генерації SEO",
      });
    } finally {
      setAiBusy(null);
    }
  }

  function updateTr(patch: Partial<TranslationDraft>) {
    setDraft((prev) => ({
      ...prev,
      translations: {
        ...prev.translations,
        [langTab]: {
          ...prev.translations[langTab],
          ...patch,
        },
      },
    }));
  }

  async function handleSaveAll() {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/products/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: draft.slug,
          categoryId: draft.categoryId,
          inciIngredients: draft.inciIngredients || null,
          isActive: draft.isActive,
          attributes: {
            badge: draft.badge,
            ritualStep: draft.ritualStep,
            timeOfDay: draft.timeOfDay,
          },
          translations: {
            uk: {
              ...draft.translations.uk,
              shortDescription: draft.translations.uk.shortDescription || null,
              description: draft.translations.uk.description || null,
              howToUse: draft.translations.uk.howToUse || null,
              seoTitle: draft.translations.uk.seoTitle || null,
              seoDescription: draft.translations.uk.seoDescription || null,
              seoKeywords: draft.translations.uk.seoKeywords || null,
              ogImageUrl: draft.translations.uk.ogImageUrl || null,
              canonicalUrl: draft.translations.uk.canonicalUrl || null,
              aiSummary: draft.translations.uk.aiSummary || null,
              faqJson: draft.translations.uk.faqJson.filter(
                (f) => f.q.trim() && f.a.trim()
              ),
            },
            en: {
              ...draft.translations.en,
              shortDescription: draft.translations.en.shortDescription || null,
              description: draft.translations.en.description || null,
              howToUse: draft.translations.en.howToUse || null,
              seoTitle: draft.translations.en.seoTitle || null,
              seoDescription: draft.translations.en.seoDescription || null,
              seoKeywords: draft.translations.en.seoKeywords || null,
              ogImageUrl: draft.translations.en.ogImageUrl || null,
              canonicalUrl: draft.translations.en.canonicalUrl || null,
              aiSummary: draft.translations.en.aiSummary || null,
              faqJson: draft.translations.en.faqJson.filter(
                (f) => f.q.trim() && f.a.trim()
              ),
            },
          },
          variants: draft.variants.map((v, idx) => ({
            ...v,
            sortOrder: idx,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Помилка збереження");
      }
      if (data.product && Array.isArray(data.product.variants)) {
        const persistedVariants = data.product.variants as Array<{
          id: string;
          sku: string;
          priceMinor: number;
          compareAtPriceMinor?: number | null;
          volumeMl: number | null;
          weightG?: number | null;
          isActive: boolean;
          sortOrder: number;
          translations?: Array<{ locale: string; title: string }>;
        }>;
        setDraft((prev) => ({
          ...prev,
          slug: typeof data.product.slug === "string" ? data.product.slug : prev.slug,
          variants: persistedVariants.map((v) => {
            const trUk = v.translations?.find((t) => t.locale === "uk");
            const trEn = v.translations?.find((t) => t.locale === "en");
            const prevMatch = prev.variants.find(
              (pv) => pv.id === v.id || pv.sku === v.sku
            );
            return {
              id: v.id,
              sku: v.sku,
              priceUah: Math.round(v.priceMinor / 100),
              compareAtPriceUah:
                v.compareAtPriceMinor != null
                  ? Math.round(v.compareAtPriceMinor / 100)
                  : prevMatch?.compareAtPriceUah ?? null,
              volumeMl: v.volumeMl,
              weightG: v.weightG ?? prevMatch?.weightG ?? null,
              isActive: v.isActive,
              sortOrder: v.sortOrder,
              titleUk: trUk?.title ?? prevMatch?.titleUk ?? "",
              titleEn: trEn?.title ?? prevMatch?.titleEn ?? "",
            };
          }),
        }));
      }
      setNotice({
        type: "ok",
        text: "Зміни збережено в БД та кеш вітрини/SEO оновлено.",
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

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setNotice(null);

    try {
      const uploadedItems: MediaDraft[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("altUk", draft.translations.uk.name);
        formData.append("altEn", draft.translations.en.name);

        const res = await fetch(`/api/admin/products/${draft.id}/media`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `Не вдалося завантажити ${file.name}`);
        }
        uploadedItems.push({
          id: data.media.id,
          url: data.media.url,
          altUk: data.media.altUk ?? "",
          altEn: data.media.altEn ?? "",
          sortOrder: data.media.sortOrder,
        });
      }
      setDraft((prev) => ({
        ...prev,
        media: [...prev.media, ...uploadedItems],
      }));
      setNotice({
        type: "ok",
        text: `Завантажено фото: ${uploadedItems.length}.`,
      });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка завантаження",
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleAddMediaByUrl() {
    if (!newImageUrl.trim()) return;
    setUploading(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/products/${draft.id}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: newImageUrl.trim(),
          altUk: draft.translations.uk.name,
          altEn: draft.translations.en.name,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося додати URL");
      setDraft((prev) => ({
        ...prev,
        media: [
          ...prev.media,
          {
            id: data.media.id,
            url: data.media.url,
            altUk: data.media.altUk ?? "",
            altEn: data.media.altEn ?? "",
            sortOrder: data.media.sortOrder,
          },
        ],
      }));
      setNewImageUrl("");
      setNotice({ type: "ok", text: "Фото додано за URL." });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка",
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveMediaMeta() {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/products/${draft.id}/media`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: draft.media.map((m, idx) => ({
            id: m.id,
            altUk: m.altUk || null,
            altEn: m.altEn || null,
            sortOrder: idx,
          })),
        }),
      });
      if (!res.ok) throw new Error("Не вдалося оновити медіа");
      setNotice({ type: "ok", text: "Порядок фото та alt-тексти збережено." });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка збереження фото",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMedia(mediaId: string) {
    if (!window.confirm("Видалити це фото з галереї товару?")) return;
    try {
      const res = await fetch(
        `/api/admin/products/${draft.id}/media/${mediaId}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Не вдалося видалити фото");
      setDraft((prev) => ({
        ...prev,
        media: prev.media.filter((m) => m.id !== mediaId),
      }));
      setNotice({ type: "ok", text: "Фото видалено." });
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка видалення",
      });
    }
  }

  function moveMedia(index: number, delta: -1 | 1) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= draft.media.length) return;
    setDraft((prev) => {
      const copy = [...prev.media];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, item);
      return { ...prev, media: copy };
    });
  }

  const serpTitle =
    (activeTr.seoTitle || activeTr.name || draft.slug).slice(0, 65) +
    " — Sophie Bilynska Cosmetics";
  const serpDesc =
    activeTr.seoDescription ||
    activeTr.shortDescription ||
    "Сертифікована натуральна косметика Sophie Bilynska зі Львова.";

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#24201C]/70 hover:text-[#12100E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад до списку товарів
          </Link>
          <h1 className="mt-1 text-2xl font-medium">
            {draft.translations.uk.name || draft.slug}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/product/${draft.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#12100E]/20 bg-[#FBF8F3] px-4 py-2 text-xs font-medium text-[#12100E] hover:bg-white"
          >
            <span>Переглянути на сайті</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase transition hover:bg-[#24201C] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? "Збереження…" : "Зберегти зміни"}</span>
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

      {/* AI Content Assistant Bar (Gemini) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B58E58]/40 bg-[#FBF8F3] px-4 py-3">
        <div className="flex items-center gap-2 text-xs">
          <Sparkles className="h-4 w-4 text-[#B58E58]" />
          <span className="font-medium text-[#12100E]">
            Gemini AI-асистент:
          </span>
          <span className="hidden text-[#24201C]/65 sm:inline">
            перевірка граматики, авто-переклад усіх полів та SEO/FAQ
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={aiBusy !== null}
            onClick={handleAiGrammar}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#12100E]/20 bg-white px-3.5 py-1.5 text-xs font-medium text-[#12100E] transition hover:border-[#B58E58] disabled:opacity-50"
          >
            <SpellCheck className="h-3.5 w-3.5 text-[#B58E58]" />
            <span>
              {aiBusy === "grammar"
                ? "Перевірка…"
                : `Граматика (${langTab.toUpperCase()})`}
            </span>
          </button>
          <button
            type="button"
            disabled={aiBusy !== null}
            onClick={handleAiTranslate}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#12100E]/20 bg-white px-3.5 py-1.5 text-xs font-medium text-[#12100E] transition hover:border-[#B58E58] disabled:opacity-50"
          >
            <Languages className="h-3.5 w-3.5 text-[#B58E58]" />
            <span>
              {aiBusy === "translate"
                ? "Переклад…"
                : `Авто-переклад ${langTab.toUpperCase()} → ${otherLang.toUpperCase()}`}
            </span>
          </button>
          <button
            type="button"
            disabled={aiBusy !== null}
            onClick={handleAiGenerateSeo}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-3.5 py-1.5 text-xs font-medium text-[#FBF8F3] transition hover:bg-[#24201C] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#B58E58]" />
            <span>
              {aiBusy === "seo" ? "Генерація…" : "SEO + AI + FAQ (UK/EN)"}
            </span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#12100E]/12 pb-3">
        {[
          { key: "content" as const, label: "Контент і INCI", icon: Layers },
          {
            key: "variants" as const,
            label: `Варіанти (${draft.variants.length})`,
            icon: Plus,
          },
          {
            key: "media" as const,
            label: `Фото (${draft.media.length})`,
            icon: ImageIcon,
          },
          { key: "seo" as const, label: "SEO та AI-пошук", icon: Globe },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                active
                  ? "bg-[#12100E] text-[#FBF8F3]"
                  : "bg-[#FBF8F3] text-[#24201C] hover:bg-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CONTENT */}
      {tab === "content" && (
        <div className="space-y-6 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium">URL Slug</label>
              <input
                value={draft.slug}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, slug: e.target.value.toLowerCase() }))
                }
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-[#B58E58]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Категорія</label>
              <select
                value={draft.categoryId}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, categoryId: e.target.value }))
                }
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
              >
                <option value="face">Обличчя (face)</option>
                <option value="body">Тіло (body)</option>
                <option value="hair">Волосся (hair)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Бейдж</label>
              <select
                value={draft.badge ?? ""}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    badge:
                      e.target.value === "bestseller" || e.target.value === "new"
                        ? e.target.value
                        : null,
                  }))
                }
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
              >
                <option value="">Без бейджа</option>
                <option value="bestseller">Bestseller</option>
                <option value="new">New</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex w-full items-center gap-2.5 rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, isActive: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#12100E]"
                />
                <span>Активний на вітрині</span>
              </label>
            </div>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center gap-2 border-t border-[#12100E]/10 pt-5">
            <span className="text-xs font-medium text-[#24201C]/60">
              Мова контенту:
            </span>
            {(["uk", "en"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLangTab(loc)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold uppercase ${
                  langTab === loc
                    ? "bg-[#B58E58] text-white"
                    : "border border-[#12100E]/15 bg-white text-[#24201C]"
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium">
                Назва товару ({langTab.toUpperCase()})
              </label>
              <input
                value={activeTr.name}
                onChange={(e) => updateTr({ name: e.target.value })}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Короткий слоган / підзаголовок ({langTab.toUpperCase()})
              </label>
              <input
                value={activeTr.shortDescription}
                onChange={(e) => updateTr({ shortDescription: e.target.value })}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Опис та ключові переваги ({langTab.toUpperCase()}) — кожен пункт з
                нового рядка
              </label>
              <textarea
                rows={5}
                value={activeTr.description}
                onChange={(e) => updateTr({ description: e.target.value })}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Спосіб застосування ({langTab.toUpperCase()})
              </label>
              <textarea
                rows={3}
                value={activeTr.howToUse}
                onChange={(e) => updateTr({ howToUse: e.target.value })}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
              />
            </div>
          </div>

          <div className="border-t border-[#12100E]/10 pt-5">
            <label className="mb-1 block text-xs font-medium">
              Повний склад INCI (єдиний для обох мов)
            </label>
            <textarea
              rows={3}
              value={draft.inciIngredients}
              onChange={(e) =>
                setDraft((p) => ({ ...p, inciIngredients: e.target.value }))
              }
              placeholder="Aqua, Glycerin, Sodium Hyaluronate, Panthenol…"
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#B58E58]"
            />
          </div>
        </div>
      )}

      {/* TAB 2: VARIANTS */}
      {tab === "variants" && (
        <div className="space-y-4 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-medium">Варіанти, SKU та ціни</h2>
              <p className="text-xs text-[#24201C]/65">
                Зміни застосуються після натискання «Зберегти зміни».
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDraft((p) => ({
                  ...p,
                  variants: [
                    ...p.variants,
                    {
                      sku: `SB-${p.slug.toUpperCase()}-${p.variants.length + 1}`,
                      titleUk: "50 мл",
                      titleEn: "50 ml",
                      volumeMl: 50,
                      weightG: null,
                      priceUah: 0,
                      compareAtPriceUah: null,
                      isActive: true,
                      sortOrder: p.variants.length,
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-4 py-2 text-xs font-medium text-[#FBF8F3]"
            >
              <Plus className="h-3.5 w-3.5" /> Додати варіант
            </button>
          </div>

          <div className="space-y-3">
            {draft.variants.map((v, idx) => (
              <div
                key={v.id ?? `new-${idx}`}
                className="grid gap-3 rounded-xl border border-[#12100E]/10 bg-white p-4 sm:grid-cols-6"
              >
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-[#24201C]/70">
                    SKU
                  </label>
                  <input
                    value={v.sku}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        variants: p.variants.map((item, i) =>
                          i === idx ? { ...item, sku: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#24201C]/70">
                    Назва (UK)
                  </label>
                  <input
                    value={v.titleUk}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        variants: p.variants.map((item, i) =>
                          i === idx ? { ...item, titleUk: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#24201C]/70">
                    Label (EN)
                  </label>
                  <input
                    value={v.titleEn}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        variants: p.variants.map((item, i) =>
                          i === idx ? { ...item, titleEn: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#24201C]/70">
                    Ціна (₴)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={v.priceUah}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        variants: p.variants.map((item, i) =>
                          i === idx
                            ? { ...item, priceUah: Number(e.target.value) || 0 }
                            : item
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex items-end justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={v.isActive}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          variants: p.variants.map((item, i) =>
                            i === idx
                              ? { ...item, isActive: e.target.checked }
                              : item
                          ),
                        }))
                      }
                      className="accent-[#12100E]"
                    />
                    Акт.
                  </label>
                  {draft.variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          variants: p.variants.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded-lg border border-red-900/15 p-1.5 text-red-700 hover:bg-red-50"
                      title="Видалити варіант"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MEDIA */}
      {tab === "media" && (
        <div className="space-y-6 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#B58E58]/50 bg-white/80 p-6 text-center transition hover:border-[#B58E58]">
              <Upload className="h-6 w-6 text-[#B58E58]" />
              <p className="mt-2 text-sm font-medium">
                {uploading
                  ? "Завантаження…"
                  : "Завантажити фото (JPEG, PNG, WebP, AVIF)"}
              </p>
              <p className="mt-0.5 text-xs text-[#24201C]/60">
                До 10 МБ · Зберігається через MediaStorage (локально або R2/S3)
              </p>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploading}
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
              />
            </label>

            <div className="flex flex-col justify-center rounded-2xl border border-[#12100E]/10 bg-white p-5">
              <p className="text-xs font-medium">Або додати фото за URL</p>
              <div className="mt-2 flex gap-2">
                <input
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="/assets/products/serum-gel.jpg або https://..."
                  className="flex-1 rounded-xl border border-[#12100E]/15 px-3 py-2 text-xs outline-none focus:border-[#B58E58]"
                />
                <button
                  type="button"
                  disabled={uploading || !newImageUrl.trim()}
                  onClick={handleAddMediaByUrl}
                  className="rounded-xl bg-[#12100E] px-4 py-2 text-xs font-medium text-white disabled:opacity-40"
                >
                  Додати
                </button>
              </div>
              <p className="mt-2 text-[11px] text-[#24201C]/60">
                Перше фото в списку автоматично стає головним на картці товару.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {draft.media.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#24201C]/60">
                Галерея порожня. Завантажте перше фото вище.
              </p>
            ) : (
              draft.media.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center gap-4 rounded-xl border border-[#12100E]/10 bg-white p-3.5"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F5F0E8]">
                    <img
                      src={item.url}
                      alt={item.altUk || draft.slug}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 rounded bg-[#12100E]/85 px-1.5 py-0.5 text-[9px] font-semibold text-white uppercase">
                        Головне
                      </span>
                    )}
                  </div>

                  <div className="grid min-w-[240px] flex-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-0.5 block text-[11px] text-[#24201C]/60">
                        Alt-текст (UK — для Google Images & AI)
                      </label>
                      <input
                        value={item.altUk}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            media: p.media.map((m) =>
                              m.id === item.id
                                ? { ...m, altUk: e.target.value }
                                : m
                            ),
                          }))
                        }
                        className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[11px] text-[#24201C]/60">
                        Alt text (EN)
                      </label>
                      <input
                        value={item.altEn}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            media: p.media.map((m) =>
                              m.id === item.id
                                ? { ...m, altEn: e.target.value }
                                : m
                            ),
                          }))
                        }
                        className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <p className="truncate font-mono text-[10px] text-[#24201C]/45 sm:col-span-2">
                      {item.url}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveMedia(idx, -1)}
                      className="rounded-lg border border-[#12100E]/15 p-1.5 disabled:opacity-30"
                      title="Вище"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.media.length - 1}
                      onClick={() => moveMedia(idx, 1)}
                      className="rounded-lg border border-[#12100E]/15 p-1.5 disabled:opacity-30"
                      title="Нижче"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMedia(item.id)}
                      className="rounded-lg border border-red-900/15 p-1.5 text-red-700 hover:bg-red-50"
                      title="Видалити"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {draft.media.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveMediaMeta}
                className="rounded-full border border-[#12100E] px-5 py-2 text-xs font-medium uppercase hover:bg-[#12100E] hover:text-white"
              >
                Зберегти порядок та Alt-тексти
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SEO & AI SEARCH (GEO) */}
      {tab === "seo" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#B58E58]" />
                <h2 className="text-base font-medium">
                  SEO для Google, Bing та інших пошуковиків
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                {(["uk", "en"] as const).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLangTab(loc)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                      langTab === loc
                        ? "bg-[#B58E58] text-white"
                        : "border border-[#12100E]/15 bg-white text-[#24201C]"
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Google SERP Preview */}
            <div className="mb-5 rounded-xl border border-[#12100E]/10 bg-white p-4">
              <p className="text-[10px] font-semibold tracking-wider text-[#24201C]/50 uppercase">
                Попередній перегляд у Google Search
              </p>
              <p className="mt-1.5 text-xs text-emerald-800">
                https://sbcosmetics.com.ua/product/{draft.slug}
              </p>
              <p className="mt-0.5 text-base font-medium text-[#1a0dab]">
                {serpTitle}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-[#4d5156]">
                {serpDesc}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label className="font-medium">
                    SEO Title ({langTab.toUpperCase()})
                  </label>
                  <span className="text-[#24201C]/55">
                    {activeTr.seoTitle.length}/60
                  </span>
                </div>
                <input
                  value={activeTr.seoTitle}
                  onChange={(e) => updateTr({ seoTitle: e.target.value })}
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Ключові слова (через кому)
                </label>
                <input
                  value={activeTr.seoKeywords}
                  onChange={(e) => updateTr({ seoKeywords: e.target.value })}
                  placeholder="сироватка для обличчя, гіалуронова кислота, натуральна косметика"
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
                />
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs">
                <label className="font-medium">
                  SEO Description ({langTab.toUpperCase()})
                </label>
                <span className="text-[#24201C]/55">
                  {activeTr.seoDescription.length}/160
                </span>
              </div>
              <textarea
                rows={2}
                value={activeTr.seoDescription}
                onChange={(e) => updateTr({ seoDescription: e.target.value })}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
              />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Canonical URL (необов’язково)
                </label>
                <input
                  value={activeTr.canonicalUrl}
                  onChange={(e) => updateTr({ canonicalUrl: e.target.value })}
                  placeholder="Автоматично: /product/slug"
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#B58E58]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  OpenGraph Image URL (для соцмереж і месенджерів)
                </label>
                <input
                  value={activeTr.ogImageUrl}
                  onChange={(e) => updateTr({ ogImageUrl: e.target.value })}
                  placeholder="Автоматично: головне фото товару"
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#B58E58]"
                />
              </div>
            </div>

            <label className="mt-4 flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={activeTr.noIndex}
                onChange={(e) => updateTr({ noIndex: e.target.checked })}
                className="h-4 w-4 accent-[#12100E]"
              />
              <span>
                Заборонити індексацію (<code>noindex</code> — приховати з Google,
                sitemap.xml та llms.txt)
              </span>
            </label>
          </div>

          {/* AI Search / GEO Block */}
          <div className="rounded-2xl border border-[#B58E58]/35 bg-[#FBF8F3] p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#B58E58]" />
              <h2 className="text-base font-medium">
                Оптимізація для AI-пошуку (ChatGPT, Perplexity, Google AI Overviews)
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#24201C]/70">
              Ці дані напряму потрапляють у <code>Product</code> /{" "}
              <code>FAQPage</code> JSON-LD та у <code>/llms-full.txt</code>.
            </p>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-medium">
                Фактичне резюме для AI ({langTab.toUpperCase()}) — для кого, які
                активи, який ефект
              </label>
              <textarea
                rows={3}
                value={activeTr.aiSummary}
                onChange={(e) => updateTr({ aiSummary: e.target.value })}
                placeholder="Наприклад: Зволожуюча гель-сироватка на основі гіалуронової кислоти, CO2-екстракту алое та D-пантенолу для сухої, чутливої та комбінованої шкіри. Без силіконів, підходить під макіяж."
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
              />
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-medium">
                  FAQ по товару ({langTab.toUpperCase()}) → FAQPage JSON-LD
                </label>
                <button
                  type="button"
                  onClick={() =>
                    updateTr({
                      faqJson: [...activeTr.faqJson, { q: "", a: "" }],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[#12100E]/20 bg-white px-3 py-1 text-xs font-medium hover:border-[#B58E58]"
                >
                  <Plus className="h-3.5 w-3.5" /> Додати питання
                </button>
              </div>

              {activeTr.faqJson.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#12100E]/15 bg-white/60 p-4 text-xs text-[#24201C]/60">
                  Додайте 2–4 реальних питання клієнтів (наприклад, «Чи підходить
                  під макіяж?», «З якого віку можна використовувати?») — AI-пошук
                  цитує їх найчастіше.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeTr.faqJson.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-[#12100E]/10 bg-white p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          value={item.q}
                          onChange={(e) =>
                            updateTr({
                              faqJson: activeTr.faqJson.map((f, i) =>
                                i === idx ? { ...f, q: e.target.value } : f
                              ),
                            })
                          }
                          placeholder="Питання…"
                          className="flex-1 rounded-lg border border-[#12100E]/15 px-2.5 py-1.5 text-xs font-medium"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateTr({
                              faqJson: activeTr.faqJson.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="rounded-lg border border-red-900/15 p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={item.a}
                        onChange={(e) =>
                          updateTr({
                            faqJson: activeTr.faqJson.map((f, i) =>
                              i === idx ? { ...f, a: e.target.value } : f
                            ),
                          })
                        }
                        placeholder="Чітка, фактична відповідь…"
                        className="w-full rounded-lg border border-[#12100E]/15 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
