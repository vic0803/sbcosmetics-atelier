"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export default function AdminNewProductPage() {
  const router = useRouter();
  const [nameUk, setNameUk] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState<"face" | "body" | "hair">("face");
  const [shortDescriptionUk, setShortDescriptionUk] = useState("");
  const [shortDescriptionEn, setShortDescriptionEn] = useState("");
  const [priceUah, setPriceUah] = useState("950");
  const [variantLabelUk, setVariantLabelUk] = useState("50 мл");
  const [variantLabelEn, setVariantLabelEn] = useState("50 ml");
  const [isActive, setIsActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim() || toSlug(nameEn),
          categoryId,
          isActive,
          nameUk: nameUk.trim(),
          nameEn: nameEn.trim(),
          shortDescriptionUk: shortDescriptionUk.trim(),
          shortDescriptionEn: shortDescriptionEn.trim(),
          priceUah: Number(priceUah) || 0,
          variantLabelUk: variantLabelUk.trim(),
          variantLabelEn: variantLabelEn.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Не вдалося створити товар");
      }
      router.push(`/admin/products/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Помилка створення");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#24201C]/70 hover:text-[#12100E]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Назад до каталогу
      </Link>

      <div>
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
          Новий товар
        </p>
        <h1 className="mt-1 text-2xl font-medium">Створення картки товару</h1>
        <p className="mt-1 text-xs text-[#24201C]/70">
          Після створення відкриється повний редактор для фото, INCI, варіантів,
          SEO та AI-пошуку.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-900/20 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Назва (UK) *
            </label>
            <input
              required
              value={nameUk}
              onChange={(e) => setNameUk(e.target.value)}
              placeholder="Гель-сироватка «Дотик шовку»"
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Name (EN) *
            </label>
            <input
              required
              value={nameEn}
              onChange={(e) => {
                setNameEn(e.target.value);
                if (!slug) setSlug(toSlug(e.target.value));
              }}
              placeholder="Silk Touch Hydrating Gel Serum"
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              URL Slug (латиниця) *
            </label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(toSlug(e.target.value))}
              placeholder="silk-touch-serum"
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Категорія</label>
            <select
              value={categoryId}
              onChange={(e) =>
                setCategoryId(e.target.value as "face" | "body" | "hair")
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            >
              <option value="face">Обличчя (face)</option>
              <option value="body">Тіло (body)</option>
              <option value="hair">Волосся (hair)</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Короткий опис (UK)
            </label>
            <input
              value={shortDescriptionUk}
              onChange={(e) => setShortDescriptionUk(e.target.value)}
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Short Tagline (EN)
            </label>
            <input
              value={shortDescriptionEn}
              onChange={(e) => setShortDescriptionEn(e.target.value)}
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Базова ціна (₴) *
            </label>
            <input
              type="number"
              min={0}
              required
              value={priceUah}
              onChange={(e) => setPriceUah(e.target.value)}
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Об’єм / Варіант (UK)
            </label>
            <input
              value={variantLabelUk}
              onChange={(e) => setVariantLabelUk(e.target.value)}
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Volume / Variant (EN)
            </label>
            <input
              value={variantLabelEn}
              onChange={(e) => setVariantLabelEn(e.target.value)}
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-[#12100E]"
          />
          <span>Опублікувати одразу на вітрині (інакше зберегти як чернетку)</span>
        </label>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/admin/products"
            className="rounded-full border border-[#12100E]/15 px-5 py-2.5 text-xs font-medium uppercase"
          >
            Скасувати
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-[#12100E] px-6 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase transition hover:bg-[#24201C] disabled:opacity-50"
          >
            {submitting ? "Створення…" : "Створити та редагувати"}
          </button>
        </div>
      </form>
    </div>
  );
}
