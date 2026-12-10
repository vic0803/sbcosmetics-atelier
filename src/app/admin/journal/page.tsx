import {
  AdminJournalClient,
  type AdminJournalRow,
} from "@/components/admin/AdminJournalClient";
import { CONTENT_ROLES, requireAdminPage } from "@/lib/admin-auth";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminJournalPage() {
  const admin = await requireAdminPage(CONTENT_ROLES);
  if (!admin) return null;

  const articles = await prisma.journalArticle.findMany({
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });

  const rows: AdminJournalRow[] = articles.map((a) => ({
    id: a.id,
    slug: a.slug,
    isPublished: a.isPublished,
    coverUrl: resolveMediaUrl(a.coverUrl),
    categoryUk: a.categoryUk,
    titleUk: a.titleUk,
    titleEn: a.titleEn,
    publishedAt: a.publishedAt.toISOString(),
  }));

  return <AdminJournalClient initialArticles={rows} />;
}
