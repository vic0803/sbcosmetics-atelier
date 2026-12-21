import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { resolveMediaUrl } from "./media-url";

export interface UploadedMediaResult {
  url: string;
  key: string;
  contentType: string;
  sizeBytes: number;
}

export interface MediaStorageProvider {
  readonly driver: "local" | "r2" | "s3";
  upload(input: {
    buffer: Buffer;
    contentType: string;
    originalName: string;
    folder?: string;
  }): Promise<UploadedMediaResult>;
  delete(urlOrKey: string): Promise<void>;
}

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function sanitizeFolder(folder: string): string {
  const cleaned = folder.replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned || "products";
}

function validateImageSignature(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 12) return false;
  if (mime === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mime === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mime === "image/avif") {
    return buffer.subarray(4, 8).toString("ascii") === "ftyp";
  }
  return false;
}

export function validateUploadInput(buffer: Buffer, contentType: string): {
  ok: true;
  ext: string;
} | {
  ok: false;
  error: string;
} {
  const ext = ALLOWED_MIME_TO_EXT[contentType];
  if (!ext) {
    return {
      ok: false,
      error: "Unsupported file format. Allowed: JPEG, PNG, WebP, AVIF.",
    };
  }
  if (buffer.length === 0) {
    return { ok: false, error: "File is empty." };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "File exceeds the 10 MB size limit." };
  }
  if (!validateImageSignature(buffer, contentType)) {
    return {
      ok: false,
      error: "File signature does not match the declared image type.",
    };
  }
  return { ok: true, ext };
}

class LocalMediaStorage implements MediaStorageProvider {
  readonly driver = "local" as const;
  private readonly baseDir = path.join(process.cwd(), "public", "uploads");

  async upload(input: {
    buffer: Buffer;
    contentType: string;
    originalName: string;
    folder?: string;
  }): Promise<UploadedMediaResult> {
    const check = validateUploadInput(input.buffer, input.contentType);
    if (!check.ok) {
      throw new Error(check.error);
    }

    const folder = sanitizeFolder(input.folder ?? "products");
    // Paths are spelled out from process.cwd() so the bundler's file tracing stays scoped to
    // public/uploads instead of pulling the whole project into the server output.
    const targetDir = path.join(process.cwd(), "public", "uploads", folder);
    await fs.mkdir(targetDir, { recursive: true });

    const filename = `${crypto.randomUUID()}${check.ext}`;
    const fullPath = path.join(process.cwd(), "public", "uploads", folder, filename);
    await fs.writeFile(fullPath, input.buffer);

    // Store only the portable storage key (e.g. "products/<uuid>.webp") in DB
    const key = `${folder}/${filename}`;
    return {
      url: resolveMediaUrl(key),
      key,
      contentType: input.contentType,
      sizeBytes: input.buffer.length,
    };
  }

  async delete(urlOrKey: string): Promise<void> {
    if (
      !urlOrKey ||
      urlOrKey.startsWith("http://") ||
      urlOrKey.startsWith("https://") ||
      urlOrKey.startsWith("/assets/")
    ) {
      // Never delete external URLs or bundled static assets
      return;
    }
    const normalized = urlOrKey
      .replace(/^\/+/, "")
      .replace(/^uploads\//, "");
    const target = path.resolve(this.baseDir, normalized);
    const uploadsRoot = path.resolve(this.baseDir);
    if (!target.startsWith(uploadsRoot + path.sep)) {
      return;
    }
    try {
      await fs.unlink(target);
    } catch {
      // File may already be removed; ignore ENOENT
    }
  }
}

class RemoteS3PlaceholderStorage implements MediaStorageProvider {
  readonly driver: "r2" | "s3";

  constructor(driver: "r2" | "s3") {
    this.driver = driver;
  }

  async upload(): Promise<UploadedMediaResult> {
    throw new Error(
      `MEDIA_STORAGE_DRIVER="${this.driver}" is not yet configured. Install @aws-sdk/client-s3 and configure S3/R2 bucket credentials, or use MEDIA_STORAGE_DRIVER="local".`
    );
  }

  async delete(): Promise<void> {
    // No-op until remote driver is wired
  }
}

let cachedProvider: MediaStorageProvider | null = null;

export function getMediaStorage(): MediaStorageProvider {
  if (cachedProvider) return cachedProvider;
  const driver = (process.env.MEDIA_STORAGE_DRIVER ?? "local").toLowerCase();
  if (driver === "r2" || driver === "s3") {
    cachedProvider = new RemoteS3PlaceholderStorage(driver);
  } else {
    cachedProvider = new LocalMediaStorage();
  }
  return cachedProvider;
}
