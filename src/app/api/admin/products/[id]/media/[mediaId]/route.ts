import { NextResponse } from "next/server";
import {
  CONTENT_ROLES,
  logAuditEvent,
  requireAdminApi,
} from "@/lib/admin-auth";
import { revalidateCatalogCache } from "@/lib/catalog";
import { getMediaStorage } from "@/lib/media-storage";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; mediaId: string }> }
) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id, mediaId } = await context.params;
  const product = await prisma.product.findFirst({
    where: { deletedAt: null, OR: [{ id }, { slug: id }] },
    select: { id: true, slug: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const media = await prisma.productMedia.findFirst({
    where: { id: mediaId, productId: product.id },
  });
  if (!media) {
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  }

  await prisma.productMedia.delete({ where: { id: media.id } });
  await getMediaStorage().delete(media.url);

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "product_media",
    objectId: media.id,
    action: "media.delete",
    before: { productId: product.id, url: media.url },
  });

  revalidateCatalogCache(product.slug);

  return NextResponse.json({ deleted: true, id: media.id });
}
