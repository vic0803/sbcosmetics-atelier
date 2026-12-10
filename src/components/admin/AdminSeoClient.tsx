"use client";

import { ArrowUpRight, Bot, Globe, Megaphone, Save, Sparkles } from "lucide-react";
import { useState } from "react";
import {
  AI_BOT_NAMES,
  type AiBotName,
  type SiteSeoSettings,
} from "@/lib/seo-config";

const BOT_DESCRIPTIONS: Record<AiBotName, string> = {
  GPTBot: "OpenAI (навчання та індексація ChatGPT)",
  "OAI-SearchBot": "OpenAI ChatGPT Search (живий пошук товарів)",
  PerplexityBot: "Perplexity AI Search (цитування каталогу)",
  ClaudeBot: "Anthropic Claude Search / Web",
  "Google-Extended": "Google Gemini & AI Overviews",
  "Applebot-Extended": "Apple Intelligence / Siri Search",
};

export function AdminSeoClient({
  initialConfig,
}: {
  initialConfig: SiteSeoSettings;
}) {
  const [config, setConfig] = useState<SiteSeoSettings>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleSave() {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/seo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteName: config.siteName,
          defaultTitleUk: config.defaultTitleUk,
          defaultTitleEn: config.defaultTitleEn,
          defaultDescriptionUk: config.defaultDescriptionUk,
          defaultDescriptionEn: config.defaultDescriptionEn,
          defaultOgImageUrl: config.defaultOgImageUrl || null,
          llmsTxtIntro: config.llmsTxtIntro || null,
          aiBotPolicy: config.aiBotPolicy,
          announcement: config.announcement,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Не вдалося зберегти налаштування SEO");
      }
      setConfig(data.config);
      setNotice({
        type: "ok",
        text: "Глобальні налаштування SEO, robots.txt та llms.txt оновлено.",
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
            Search & Generative Engine Optimization
          </p>
          <h1 className="mt-1 text-2xl font-medium">
            SEO для Google, Bing та AI-пошуку
          </h1>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase transition hover:bg-[#24201C] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? "Збереження…" : "Зберегти налаштування"}</span>
        </button>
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

      {/* Live endpoints strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/sitemap.xml", title: "/sitemap.xml", sub: "Google · Bing" },
          { href: "/robots.txt", title: "/robots.txt", sub: "Краулери + AI-боти" },
          { href: "/llms.txt", title: "/llms.txt", sub: "Короткий AI-індекс" },
          { href: "/llms-full.txt", title: "/llms-full.txt", sub: "Повний каталог + INCI" },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-[#12100E]/10 bg-[#FBF8F3] px-4 py-3 transition hover:border-[#B58E58]"
          >
            <div>
              <p className="font-mono text-xs font-semibold">{item.title}</p>
              <p className="text-[11px] text-[#24201C]/60">{item.sub}</p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#B58E58]" />
          </a>
        ))}
      </div>

      {/* Announcement / Promo Bar Control */}
      <div className="space-y-4 rounded-2xl border border-[#B58E58]/40 bg-[#FBF8F3] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[#B58E58]" />
            <h2 className="text-base font-medium">
              Рядок акцій / оголошень у шапці сайту
            </h2>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={config.announcement.enabled}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  announcement: {
                    ...p.announcement,
                    enabled: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 accent-[#12100E]"
            />
            <span>Показувати на вітрині</span>
          </label>
        </div>

        {/* Live Dark Bar Preview */}
        {config.announcement.enabled && (
          <div className="flex h-8 items-center justify-center rounded-lg bg-[#16212C] px-3 text-center text-[11px] font-medium tracking-[0.14em] text-white/90 uppercase">
            <span className="truncate">
              {config.announcement.textUk || "Введіть текст акції…"}
            </span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Текст акції (UK)
            </label>
            <input
              value={config.announcement.textUk}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  announcement: { ...p.announcement, textUk: e.target.value },
                }))
              }
              placeholder="Безкоштовна доставка від 1 500 ₴ · Промокод SOPHIE10"
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Promo Text (EN)
            </label>
            <input
              value={config.announcement.textEn}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  announcement: { ...p.announcement, textEn: e.target.value },
                }))
              }
              placeholder="Free delivery from ₴1,500 · Code SOPHIE10"
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Посилання при кліку (необов’язково, наприклад /catalog або
            /catalog?category=sets)
          </label>
          <input
            value={config.announcement.href ?? ""}
            onChange={(e) =>
              setConfig((p) => ({
                ...p,
                announcement: {
                  ...p.announcement,
                  href: e.target.value || null,
                },
              }))
            }
            placeholder="/catalog"
            className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#B58E58]"
          />
        </div>
      </div>

      {/* Global Meta Defaults */}
      <div className="space-y-4 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[#B58E58]" />
          <h2 className="text-base font-medium">Глобальні мета-дані сайту</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Назва бренду (Site Name)
            </label>
            <input
              value={config.siteName}
              onChange={(e) =>
                setConfig((p) => ({ ...p, siteName: e.target.value }))
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              OpenGraph Image за замовчуванням
            </label>
            <input
              value={config.defaultOgImageUrl}
              onChange={(e) =>
                setConfig((p) => ({ ...p, defaultOgImageUrl: e.target.value }))
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Default Title (UK)
            </label>
            <input
              value={config.defaultTitleUk}
              onChange={(e) =>
                setConfig((p) => ({ ...p, defaultTitleUk: e.target.value }))
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Default Title (EN)
            </label>
            <input
              value={config.defaultTitleEn}
              onChange={(e) =>
                setConfig((p) => ({ ...p, defaultTitleEn: e.target.value }))
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Default Description (UK)
            </label>
            <textarea
              rows={3}
              value={config.defaultDescriptionUk}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  defaultDescriptionUk: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Default Description (EN)
            </label>
            <textarea
              rows={3}
              value={config.defaultDescriptionEn}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  defaultDescriptionEn: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
            />
          </div>
        </div>
      </div>

      {/* AI Search (llms.txt + robots.txt AI Bots) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#B58E58]/35 bg-[#FBF8F3] p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#B58E58]" />
            <h2 className="text-base font-medium">
              Опис бренду для /llms.txt
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#24201C]/70">
            Короткий, фактологічний опис Sophie Bilynska Cosmetics, який читають
            AI-пошуковики перед переліком ваших товарів.
          </p>
          <textarea
            rows={7}
            value={config.llmsTxtIntro}
            onChange={(e) =>
              setConfig((p) => ({ ...p, llmsTxtIntro: e.target.value }))
            }
            className="mt-3 w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58E58]"
          />
        </div>

        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[#B58E58]" />
            <h2 className="text-base font-medium">
              Політика AI-краулерів (robots.txt)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#24201C]/70">
            Увімкніть доступ, щоб AI-пошуковики могли індексувати ваш каталог,
            ціни та FAQ.
          </p>
          <div className="mt-4 divide-y divide-[#12100E]/10">
            {AI_BOT_NAMES.map((bot) => (
              <label
                key={bot}
                className="flex cursor-pointer items-center justify-between gap-3 py-2.5"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-[#12100E]">
                    {bot}
                  </p>
                  <p className="text-[11px] text-[#24201C]/60">
                    {BOT_DESCRIPTIONS[bot]}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={config.aiBotPolicy[bot] !== false}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      aiBotPolicy: {
                        ...p.aiBotPolicy,
                        [bot]: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-[#12100E]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
