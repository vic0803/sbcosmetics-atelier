import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { auth } from "./auth";

export const GUEST_CART_COOKIE = "sb_guest_cart";

export async function getServerSession() {
  const hdrs = await headers();
  return auth.api.getSession({ headers: hdrs });
}

export async function getGuestToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(GUEST_CART_COOKIE)?.value ?? null;
}

export async function getOrCreateGuestToken(): Promise<{
  token: string;
  isNew: boolean;
}> {
  const existing = await getGuestToken();
  if (existing) {
    return { token: existing, isNew: false };
  }
  const token = crypto.randomBytes(24).toString("hex");
  return { token, isNew: true };
}

export function makeVariantId(productId: string, variantIndex: number): string {
  return `${productId}__v${variantIndex}`;
}

export function parseVariantId(variantId: string): {
  productId: string;
  variantIndex: number;
} {
  const sep = variantId.lastIndexOf("__v");
  if (sep === -1) {
    return { productId: variantId, variantIndex: 0 };
  }
  const productId = variantId.slice(0, sep);
  const idx = Number.parseInt(variantId.slice(sep + 3), 10);
  return {
    productId,
    variantIndex: Number.isNaN(idx) ? 0 : idx,
  };
}

export function hashCertificateCode(code: string): string {
  return crypto
    .createHash("sha256")
    .update(code.trim().toUpperCase())
    .digest("hex");
}
