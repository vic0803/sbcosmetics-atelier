import { assetPath } from "./assets";

/**
 * Resolves a stored media reference into a browser-loadable URL.
 *
 * - Pure storage keys (e.g. "products/550e8400-....webp") are prefixed with
 *   NEXT_PUBLIC_MEDIA_BASE_URL (defaults to "/uploads" locally, or your R2/S3
 *   public CDN domain in production).
 * - Root-relative static assets (e.g. "/assets/products/serum-gel.jpg") are
 *   passed through assetPath().
 * - Absolute http(s) URLs are returned as-is.
 */
export function resolveMediaUrl(keyOrUrl: string): string {
  if (!keyOrUrl) return "";
  if (keyOrUrl.startsWith("http://") || keyOrUrl.startsWith("https://")) {
    return keyOrUrl;
  }
  if (keyOrUrl.startsWith("/")) {
    return assetPath(keyOrUrl);
  }
  const base = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "/uploads").replace(
    /\/+$/,
    ""
  );
  const cleanKey = keyOrUrl.replace(/^\/+/, "");
  if (base.startsWith("http://") || base.startsWith("https://")) {
    return `${base}/${cleanKey}`;
  }
  return assetPath(`${base}/${cleanKey}`);
}
