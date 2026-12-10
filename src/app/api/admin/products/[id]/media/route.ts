import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CONTENT_ROLES,
  logAuditEvent,
  requireAdminApi,
} from "@/lib/admin-auth";
import { revalidateCatalogCache } from "@/lib/catalog";
import { getMediaStorage } from "@/lib/media-storage";
import { resolveMediaUrl } from "@/lib/media-url";
import { prisma } from "@/lib/prisma";

const urlMediaSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(1000)
    .refine(
      (v) => v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://"),
      "URL must start with /, http://, or https://"
    ),
  altUk: z.string().trim().max(250).optional().default(""),
  altEn: z.string().trim().max(250).optional().default(""),
  variantId: z.string().trim().nullable().optional(),
});

const batchUpdateMediaSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().uuid(),
      altUk: z.string().trim().max(250).nullable().optional(),
      altEn: z.string().trim().max(250).nullable().optional(),
      sortOrder: z.number().int().min(0),
    })
  ),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const product = await prisma.product.findFirst({
    where: { deletedAt: null, OR: [{ id }, { slug: id }] },
    select: { id: true, slug: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const maxOrderAgg = await prisma.productMedia.aggregate({
    where: { productId: product.id },
    _max: { sortOrder: true },
  });
  const nextOrder = (maxOrderAgg._max.sortOrder ?? -1) + 1;

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing image file field" },
        { status: 400 }
      );
    }

    const altUk = String(formData.get("altUk") ?? "").trim();
    const altEn = String(formData.get("altEn") ?? "").trim();
    const variantIdRaw = formData.get("variantId");
    const variantId =
      typeof variantIdRaw === "string" && variantIdRaw.trim()
        ? variantIdRaw.trim()
        : null;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    try {
      const storage = getMediaStorage();
      const uploaded = await storage.upload({
        buffer,
        contentType: file.type,
        originalName: file.name,
        folder: "products",
      });

      const created = await prisma.productMedia.create({
        data: {
          productId: product.id,
          variantId,
          mediaType: "image",
          url: uploaded.key,
          altUk: altUk || null,
          altEn: altEn || null,
          sortOrder: nextOrder,
        },
      });

      await logAuditEvent({
        actorId: authResult.user.id,
        objectType: "product_media",
        objectId: created.id,
        action: "media.upload",
        after: { productId: product.id, key: created.url },
      });

      revalidateCatalogCache(product.slug);

      return NextResponse.json(
        {
          media: {
            ...created,
            storageKey: created.url,
            url: resolveMediaUrl(created.url),
          },
        },
        { status: 201 }
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to upload image";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  const body = await request.json().catch(() => null);
  const parsed = urlMediaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid media payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const created = await prisma.productMedia.create({
    data: {
      productId: product.id,
      variantId: parsed.data.variantId ?? null,
      mediaType: "image",
      url: parsed.data.url,
      altUk: parsed.data.altUk || null,
      altEn: parsed.data.altEn || null,
      sortOrder: nextOrder,
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "product_media",
    objectId: created.id,
    action: "media.add_url",
    after: { productId: product.id, url: created.url },
  });

  revalidateCatalogCache(product.slug);

  return NextResponse.json({ media: created }, { status: 201 });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminApi(CONTENT_ROLES);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const product = await prisma.product.findFirst({
    where: { deletedAt: null, OR: [{ id }, { slug: id }] },
    select: { id: true, slug: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = batchUpdateMediaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid media update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  await prisma.$transaction(
    parsed.data.items.map((item) =>
      prisma.productMedia.updateMany({
        where: { id: item.id, productId: product.id },
        data: {
          sortOrder: item.sortOrder,
          altUk: item.altUk ?? null,
          altEn: item.altEn ?? null,
        },
      })
    )
  );

  const updatedMedia = await prisma.productMedia.findMany({
    where: { productId: product.id },
    orderBy: { sortOrder: "asc" },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "product_media",
    objectId: product.id,
    action: "media.reorder_or_alt_update",
    after: { count: updatedMedia.length },
  });

  revalidateCatalogCache(product.slug);

  return NextResponse.json({ media: updatedMedia });
}
