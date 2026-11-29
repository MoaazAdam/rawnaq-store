import type { UploadImageInput } from "./types";

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

export function sanitizeFolderSegment(folder: string): string {
  return folder
    .replace(/\\/g, "/")
    .split("/")
    .map((seg) => seg.replace(/[^a-zA-Z0-9_-]/g, ""))
    .filter(Boolean)
    .join("/");
}

/**
 * Verifies file size, MIME type, and magic bytes, returning the canonical extension.
 */
export function validateImageUpload(input: UploadImageInput, maxBytes: number): string {
  if (input.buffer.length === 0) {
    throw new Error("الملف المرفوع فارغ.");
  }
  if (input.buffer.length > maxBytes) {
    const mb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    throw new Error(`حجم الصورة يتجاوز الحد الأقصى المسموح (${mb} ميجابايت).`);
  }

  const normalizedMime = input.mimeType.toLowerCase().trim();
  const mapped = ALLOWED_MIME_EXTENSIONS[normalizedMime];
  if (!mapped || input.buffer.length < 12) {
    throw new Error("صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG, PNG, WebP, AVIF.");
  }

  const isJpeg = input.buffer[0] === 0xff && input.buffer[1] === 0xd8 && input.buffer[2] === 0xff;
  const isPng =
    input.buffer[0] === 0x89 &&
    input.buffer[1] === 0x50 &&
    input.buffer[2] === 0x4e &&
    input.buffer[3] === 0x47;
  const isWebp =
    input.buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    input.buffer.subarray(8, 12).toString("ascii") === "WEBP";
  const isAvif = input.buffer.subarray(4, 8).toString("ascii") === "ftyp";

  if (
    (mapped === ".jpg" && isJpeg) ||
    (mapped === ".png" && isPng) ||
    (mapped === ".webp" && isWebp) ||
    (mapped === ".avif" && isAvif)
  ) {
    return mapped;
  }

  throw new Error("صيغة الصورة غير مدعومة. الصيغ المسموحة: JPG, PNG, WebP, AVIF.");
}
