export const PRODUCT_IMAGE_FALLBACK = "/images/placeholder-product.svg";

/**
 * Applies safe automatic format/quality/width optimizations for Cloudinary delivery URLs
 * while leaving local `/api/media/...` paths and pre-transformed URLs untouched.
 */
export function optimizeImageUrl(url: string | undefined | null, width = 900): string {
  if (!url) return PRODUCT_IMAGE_FALLBACK;
  const trimmed = url.trim();
  if (!trimmed) return PRODUCT_IMAGE_FALLBACK;

  if (!trimmed.startsWith("https://res.cloudinary.com/")) {
    return trimmed;
  }

  const marker = "/image/upload/";
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return trimmed;

  const afterUpload = trimmed.slice(idx + marker.length);
  // Skip if a transformation segment is already present before the version or folder
  if (
    afterUpload.startsWith("f_") ||
    afterUpload.startsWith("q_") ||
    afterUpload.startsWith("w_") ||
    afterUpload.startsWith("c_")
  ) {
    return trimmed;
  }

  const safeWidth = Number.isFinite(width) && width > 0 ? Math.round(width) : 900;
  return `${trimmed.slice(0, idx + marker.length)}f_auto,q_auto,w_${safeWidth},c_limit/${afterUpload}`;
}
