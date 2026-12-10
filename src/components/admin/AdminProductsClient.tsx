"use client";

import {
  CheckCircle2,
  Eye,
  EyeOff,
  ImageIcon,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export interface AdminProductRow {
  id: string;
  slug: string;
  categoryId: string;
  isActive: boolean;
  nameUk: string;
  nameEn: string;
  primaryImage: string | null;
  mediaCount: number;
  variantsCount: number;
  minPriceUah: number;
  totalStock: number;
  hasSeoMeta: boolean;
  hasAiGeo: boolean;
  noIndex: boolean;
  updatedAt: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  face: "Обличчя",
  body: "Тіло",
  hair: "Волосся",
  sets: "Набори",
};

export function AdminProductsClient({
  initialProducts,
}: {
  initialProducts: AdminProductRow[];
}) {
  const [products, setProducts] = useState<AdminProductRow[]>(initialProducts);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.nameUk.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [products, query, categoryFilter]);

  async function toggleActive(row: AdminProductRow) {
    setBusyId(row.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/products/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !row.isActive }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Не вдалося змінити статус");
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id === row.id ? { ...p, isActive: !row.isActive } : p
        )
      );
      setMessage(
        !row.isActive
          ? `Товар «${row.nameUk}» опубліковано на вітрині.`
          : `Товар «${row.nameUk}» приховано з вітрини.`
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Помилка оновлення");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(row: AdminProductRow) {
    if (
      !window.confirm(
        `Архівувати (прибрати з каталогу) «${row.nameUk}»? Історія попередніх замовлень збережеться.`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/products/${row.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Не вдалося видалити товар");
      }
      setProducts((prev) => prev.filter((p) => p.id !== row.id));
      setMessage(`Товар «${row.nameUk}» архівовано.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Помилка видалення");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
            Каталог і Контент
          </p>
          <h1 className="mt-1 text-2xl font-medium">Товари та фото</h1>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase transition hover:bg-[#24201C]"
        >
          <Plus className="h-4 w-4" />
          <span>Додати товар</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#24201C]/40" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук за назвою або slug…"
            className="w-full rounded-xl border border-[#12100E]/15 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-[#B58E58]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "all", label: "Усі" },
            { key: "face", label: "Обличчя" },
            { key: "body", label: "Тіло" },
            { key: "hair", label: "Волосся" },
          ].map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategoryFilter(cat.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                categoryFilter === cat.key
                  ? "bg-[#12100E] text-[#FBF8F3]"
                  : "border border-[#12100E]/15 bg-white text-[#24201C] hover:border-[#B58E58]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-[#B58E58]/40 bg-[#FBF8F3] px-4 py-3 text-sm text-[#12100E]">
          {message}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#12100E]/10 bg-[#12100E]/[0.03] text-[11px] font-semibold tracking-wider text-[#24201C]/60 uppercase">
              <tr>
                <th className="px-4 py-3">Товар</th>
                <th className="px-4 py-3">Категорія</th>
                <th className="px-4 py-3">Ціна / Варіанти</th>
                <th className="px-4 py-3">Фото</th>
                <th className="px-4 py-3">SEO / AI</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#12100E]/10">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-[#24201C]/60"
                  >
                    Товарів не знайдено.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.id}
                    className="transition hover:bg-[#12100E]/[0.02]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#12100E]/10 bg-[#F5F0E8]">
                          {row.primaryImage ? (
                            <img
                              src={row.primaryImage}
                              alt={row.nameUk}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#24201C]/30">
                              <ImageIcon className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${row.id}`}
                            className="block truncate font-medium text-[#12100E] hover:text-[#B58E58]"
                          >
                            {row.nameUk}
                          </Link>
                          <p className="truncate font-mono text-[11px] text-[#24201C]/50">
                            /{row.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {CATEGORY_LABELS[row.categoryId] ?? row.categoryId}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium">від {row.minPriceUah} ₴</p>
                      <p className="text-[#24201C]/55">
                        {row.variantsCount} вар. · склад: {row.totalStock}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#12100E]/5 px-2.5 py-1">
                        <ImageIcon className="h-3.5 w-3.5 text-[#B58E58]" />
                        {row.mediaCount}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            row.hasSeoMeta
                              ? "bg-emerald-900/10 text-emerald-800"
                              : "bg-amber-900/10 text-amber-800"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          SEO
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            row.hasAiGeo
                              ? "bg-[#B58E58]/20 text-[#7A5929]"
                              : "bg-[#12100E]/8 text-[#24201C]/55"
                          }`}
                        >
                          <Sparkles className="h-3 w-3" />
                          AI
                        </span>
                        {row.noIndex && (
                          <span className="rounded-full bg-red-900/10 px-2 py-0.5 text-[10px] font-medium text-red-800">
                            noindex
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => toggleActive(row)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                          row.isActive
                            ? "bg-emerald-900/10 text-emerald-800 hover:bg-emerald-900/15"
                            : "bg-[#12100E]/10 text-[#24201C]/70 hover:bg-[#12100E]/15"
                        }`}
                      >
                        {row.isActive ? (
                          <>
                            <Eye className="h-3.5 w-3.5" /> Активний
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> Чернетка
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/admin/products/${row.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#12100E]/15 bg-white px-2.5 py-1.5 text-xs font-medium text-[#12100E] transition hover:border-[#B58E58]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Редагувати
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => handleDelete(row)}
                          className="rounded-lg border border-red-900/15 bg-white p-1.5 text-red-700 transition hover:bg-red-50"
                          title="Архівувати товар"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
