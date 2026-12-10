import { notFound } from "next/navigation";
import {
  AdminJournalEditorClient,
  type AdminJournalDetail,
  type JournalSectionDraft,
} from "@/components/admin/AdminJournalEditorClient";
import { CONTENT_ROLES, requireAdminPage } from "@/lib/admin-auth";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function parseSections(raw: unknown): JournalSectionDraft[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is JournalSectionDraft => Boolean(item && typeof item === "object"))
    .map((s) => ({
      heading: { uk: String(s.heading?.uk ?? ""), en: String(s.heading?.en ?? "") },
      body: { uk: String(s.body?.uk ?? ""), en: String(s.body?.en ?? "") },
    }));
}

export default async function AdminJournalEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdminPage(CONTENT_ROLES);
  if (!admin) return null;

  const { id } = await params;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const article = await prisma.journalArticle.findFirst({
    where: isUuid ? { id } : { slug: id },
  });
  if (!article) notFound();

  const initial: AdminJournalDetail = {
    id: article.id,
    slug: article.slug,
    isPublished: article.isPublished,
    coverUrl: article.coverUrl,
    coverPreviewUrl: resolveMediaUrl(article.coverUrl),
    categoryUk: article.categoryUk,
    categoryEn: article.categoryEn,
    readTimeUk: article.readTimeUk,
    readTimeEn: article.readTimeEn,
    titleUk: article.titleUk,
    titleEn: article.titleEn,
    excerptUk: article.excerptUk,
    excerptEn: article.excerptEn,
    sections: parseSections(article.sectionsJson),
    seoTitleUk: article.seoTitleUk ?? "",
    seoTitleEn: article.seoTitleEn ?? "",
    seoDescriptionUk: article.seoDescriptionUk ?? "",
    seoDescriptionEn: article.seoDescriptionEn ?? "",
  };

  return <AdminJournalEditorClient initialArticle={initial} />;
}
