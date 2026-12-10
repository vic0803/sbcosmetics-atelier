import {
  AdminProductsClient,
  type AdminProductRow,
} from "@/components/admin/AdminProductsClient";
import { CONTENT_ROLES, requireAdminPage } from "@/lib/admin-auth";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const admin = await requireAdminPage(CONTENT_ROLES);
  if (!admin) return null;

  const products = await prisma.product.findMany({
    where: { deletedAt: null, categoryId: { not: "sets" } },
    include: {
      translations: true,
      variants: {
        where: { deletedAt: null },
        orderBy: { sortOrder: "asc" },
        include: {
          inventoryLots: {
            where: { status: "active" },
            select: { currentQty: true },
          },
        },
      },
      media: {
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  const rows: AdminProductRow[] = products.map((p) => {
    const trUk = p.translations.find((t) => t.locale === "uk");
    const trEn = p.translations.find((t) => t.locale === "en");
    const totalStock = p.variants.reduce(
      (sum, v) =>
        sum + v.inventoryLots.reduce((lotSum, l) => lotSum + l.currentQty, 0),
      0
    );
    const minPriceMinor = p.variants.length
      ? Math.min(...p.variants.map((v) => v.priceMinor))
      : 0;

    return {
      id: p.id,
      slug: p.slug,
      categoryId: p.categoryId,
      isActive: p.isActive,
      nameUk: trUk?.name ?? p.slug,
      nameEn: trEn?.name ?? trUk?.name ?? p.slug,
      primaryImage: p.media[0] ? resolveMediaUrl(p.media[0].url) : null,
      mediaCount: p.media.length,
      variantsCount: p.variants.length,
      minPriceUah: Math.round(minPriceMinor / 100),
      totalStock,
      hasSeoMeta: Boolean(
        trUk?.seoTitle?.trim() && trUk?.seoDescription?.trim()
      ),
      hasAiGeo: Boolean(trUk?.aiSummary?.trim()),
      noIndex: Boolean(trUk?.noIndex),
      updatedAt: p.updatedAt.toISOString(),
    };
  });

  return <AdminProductsClient initialProducts={rows} />;
}
