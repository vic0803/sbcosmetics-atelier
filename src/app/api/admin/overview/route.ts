import { NextResponse } from "next/server";
import { requireAdminApi, STAFF_ROLES } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const authResult = await requireAdminApi(STAFF_ROLES);
  if (!authResult.ok) return authResult.response;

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
      take: 8,
    }),
  ]);

  const seoMetaComplete = translations.filter(
    (t) => Boolean(t.seoTitle?.trim()) && Boolean(t.seoDescription?.trim())
  ).length;
  const aiSummaryComplete = translations.filter((t) =>
    Boolean(t.aiSummary?.trim())
  ).length;
  const faqComplete = translations.filter(
    (t) => Array.isArray(t.faqJson) && t.faqJson.length > 0
  ).length;

  return NextResponse.json({
    user: authResult.user,
    metrics: {
      totalProducts,
      activeProducts,
      draftProducts: totalProducts - activeProducts,
      totalMedia,
      ordersCount,
      manualReviewOrders,
      outboxPending,
      outboxFailed,
    },
    seoHealth: {
      totalChecked: translations.length,
      seoMetaComplete,
      aiSummaryComplete,
      faqComplete,
    },
    recentAudit,
  });
}
