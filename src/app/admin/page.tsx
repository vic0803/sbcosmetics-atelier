import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Globe,
  ImageIcon,
  Package,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { requireAdminPage, STAFF_ROLES } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const admin = await requireAdminPage(STAFF_ROLES);
  if (!admin) return null;

  const [
    totalProducts,
    activeProducts,
    totalMedia,
    ordersCount,
    manualReviewOrders,
    outboxPending,
    outboxFailed,
    translations,
    recentAudit,
  ] = await Promise.all([
    prisma.product.count({
      where: { deletedAt: null, categoryId: { not: "sets" } },
    }),
    prisma.product.count({
      where: { deletedAt: null, isActive: true, categoryId: { not: "sets" } },
    }),
    prisma.productMedia.count(),
    prisma.order.count(),
    prisma.order.count({ where: { orderStatus: "needs_manual_review" } }),
    prisma.outboxEvent.count({ where: { status: "pending" } }),
    prisma.outboxEvent.count({
      where: { status: { in: ["failed", "unknown_outcome"] } },
    }),
    prisma.productTranslation.findMany({
      where: {
        locale: "uk",
        product: { deletedAt: null, categoryId: { not: "sets" } },
      },
      select: {
        seoTitle: true,
        seoDescription: true,
        aiSummary: true,
        faqJson: true,
      },
    }),
    prisma.auditEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const totalChecked = translations.length || 1;
  const seoMetaComplete = translations.filter(
    (t) => Boolean(t.seoTitle?.trim()) && Boolean(t.seoDescription?.trim())
  ).length;
  const aiSummaryComplete = translations.filter((t) =>
    Boolean(t.aiSummary?.trim())
  ).length;
  const faqComplete = translations.filter(
    (t) => Array.isArray(t.faqJson) && t.faqJson.length > 0
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
            Atelier Control Center
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[#12100E]">
            Огляд магазину
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/products/new"
            className="rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase transition hover:bg-[#24201C]"
          >
            + Новий товар
          </Link>
          <Link
            href="/admin/seo"
            className="rounded-full border border-[#12100E]/20 bg-[#FBF8F3] px-5 py-2.5 text-xs font-medium tracking-wider text-[#12100E] uppercase transition hover:bg-white"
          >
            Налаштування SEO & AI
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase tracking-wider">
              Товари
            </span>
            <Package className="h-4 w-4 text-[#B58E58]" />
          </div>
          <p className="mt-3 text-3xl font-medium">{activeProducts}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Активних із {totalProducts} · чернеток:{" "}
            {totalProducts - activeProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase tracking-wider">
              Медіафайли
            </span>
            <ImageIcon className="h-4 w-4 text-[#B58E58]" />
          </div>
          <p className="mt-3 text-3xl font-medium">{totalMedia}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Фото у галереях каталогу
          </p>
        </div>

        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase tracking-wider">
              Замовлення
            </span>
            <ShoppingCart className="h-4 w-4 text-[#B58E58]" />
          </div>
          <p className="mt-3 text-3xl font-medium">{ordersCount}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Потребують уваги: {manualReviewOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase tracking-wider">
              Черга Outbox
            </span>
            {outboxFailed > 0 ? (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            )}
          </div>
          <p className="mt-3 text-3xl font-medium">{outboxPending}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Помилок / таймаутів: {outboxFailed}
          </p>
        </div>
      </div>

      {/* SEO & AI Search Readiness + Live Endpoints */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#B58E58]" />
              <h2 className="text-base font-medium">
                Готовність до Google та AI-пошуку (GEO)
              </h2>
            </div>
            <Link
              href="/admin/products"
              className="text-xs font-medium text-[#B58E58] hover:underline"
            >
              Редагувати товари →
            </Link>
          </div>

          <div className="mt-5 space-y-4">
            {[
              {
                label: "SEO Title & Description (Google / Bing)",
                done: seoMetaComplete,
                total: translations.length,
              },
              {
                label: "AI Factual Summary (ChatGPT / Perplexity / Google AI)",
                done: aiSummaryComplete,
                total: translations.length,
              },
              {
                label: "FAQ-блоки (FAQPage JSON-LD + llms-full.txt)",
                done: faqComplete,
                total: translations.length,
              },
            ].map((row) => {
              const pct = Math.round((row.done / totalChecked) * 100);
              return (
                <div key={row.label}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#24201C]">
                      {row.label}
                    </span>
                    <span className="text-[#24201C]/70">
                      {row.done} / {row.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#12100E]/10">
                    <div
                      className="h-full rounded-full bg-[#B58E58] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#B58E58]" />
            <h2 className="text-base font-medium">Живі SEO / AI-файли</h2>
          </div>
          <p className="mt-1.5 text-xs text-[#24201C]/70">
            Оновлюються автоматично після кожного збереження в адмінці.
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            {[
              { href: "/sitemap.xml", label: "sitemap.xml", desc: "Карта сайту для Google/Bing" },
              { href: "/robots.txt", label: "robots.txt", desc: "Правила індексації та AI-ботів" },
              { href: "/llms.txt", label: "llms.txt", desc: "Короткий індекс для AI-пошуку" },
              { href: "/llms-full.txt", label: "llms-full.txt", desc: "Повний каталог, INCI та FAQ для LLM" },
            ].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-[#12100E]/10 bg-white/70 px-3.5 py-2.5 transition hover:border-[#B58E58]/60"
                >
                  <div>
                    <p className="font-mono text-xs font-medium text-[#12100E]">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#24201C]/60">{item.desc}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#B58E58]" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recent Audit */}
      <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6">
        <h2 className="text-base font-medium">Останні зміни (Audit Log)</h2>
        {recentAudit.length === 0 ? (
          <p className="mt-3 text-sm text-[#24201C]/60">
            Поки немає зафіксованих змін в адмінці.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#12100E]/10 text-sm">
            {recentAudit.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-[#12100E]/8 px-2 py-0.5 font-mono text-[11px]">
                    {ev.action}
                  </span>
                  <span className="text-xs text-[#24201C]/80">
                    {ev.objectType} · <strong>{ev.objectId}</strong>
                  </span>
                </div>
                <span className="text-xs text-[#24201C]/50">
                  {ev.createdAt.toLocaleString("uk-UA")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
