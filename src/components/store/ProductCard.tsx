"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Heart } from "lucide-react";
import type { ProductDTO } from "@/lib/products";
import { getDiscountPercent } from "@/lib/inventory";
import { DEPARTMENT_TRANSLATIONS, getCurrencyLabel, localizeProduct, translateColor } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/media";
import { localizePath } from "@/lib/seo";
import { useCart, useLocale } from "@/components/providers/AppProviders";
import { useWishlist } from "@/components/providers/WishlistProvider";

export function ProductCard({
  product,
  priority = false,
}: {
  product: ProductDTO;
  priority?: boolean;
}) {
  const { storeConfig } = useCart();
  const { locale, isRtl, t } = useLocale();
  const wishlist = useWishlist();
  const localized = localizeProduct(product, locale);
  const [imageIdx, setImageIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  const images = product.images.length > 0 ? product.images : [];
  const activeImage = optimizeImageUrl(images[imageIdx]?.url, 700);
  const productHref = localizePath(`/products/${product.slug}`, locale);
  const fallbackAlt = `${localized.title} — ${localized.categoryType}`;
  const discountPct = getDiscountPercent(product.price, product.compareAtPrice);
  const isWished = wishlist.has(product.id);

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length <= 1) return;
    setImgFailed(false);
    setImageIdx((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length <= 1) return;
    setImgFailed(false);
    setImageIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <article className="group flex flex-col rounded-xl sm:rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden transition-all duration-300 hover:border-[var(--accent)]/60 hover:shadow-lg">
      {/* Image Gallery Preview */}
      <Link href={productHref} className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--bg-subtle)]">
        {!imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activeImage}
            alt={locale === "ar" ? images[imageIdx]?.alt || fallbackAlt : fallbackAlt}
            width={600}
            height={750}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              !product.inStock ? "opacity-65 grayscale-[30%]" : ""
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#f3ece2] via-[#e9decb] to-[#d8c4a6] p-4 text-center">
            <span className="text-xs font-bold text-[#6e583b]">{localized.categoryType}</span>
            <span className="mt-1 text-[11px] text-[#7c694e] line-clamp-2">{localized.title}</span>
          </div>
        )}

        {/* Top Right: Availability / Discount Badges */}
        <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex flex-col items-end gap-1">
          <span
            className={`rounded-full px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-bold backdrop-blur-md border ${
              product.inStock
                ? "bg-emerald-950/75 text-emerald-100 border-emerald-400/30"
                : "bg-rose-950/80 text-rose-100 border-rose-400/30"
            }`}
          >
            {product.inStock ? t.inStock : t.outOfStock}
          </span>
          {discountPct > 0 && (
            <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
              {isRtl ? `خصم ${discountPct}%` : `${discountPct}% OFF`}
            </span>
          )}
        </div>

        {/* Top Left: Wishlist Heart + Category */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void wishlist.toggle(product.id);
            }}
            aria-label={isRtl ? "إضافة للمفضلة" : "Add to Wishlist"}
            className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
              isWished
                ? "border-rose-500/40 bg-rose-500 text-white"
                : "border-[var(--border)] bg-[var(--bg)]/85 text-[var(--fg)] hover:text-rose-500"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isWished ? "fill-current" : ""}`} />
          </button>
          <span className="hidden sm:inline-flex rounded-full bg-[var(--bg)]/85 backdrop-blur-md px-2.5 py-1 text-[11px] font-medium text-[var(--fg)] border border-[var(--border)]">
            {localized.categoryType}
          </span>
        </div>

        {/* Multi-Image Controls */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevImage}
              aria-label={isRtl ? "الصورة السابقة" : "Previous image"}
              className="absolute right-1.5 sm:right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition hover:bg-black/75"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              aria-label={isRtl ? "الصورة التالية" : "Next image"}
              className="absolute left-1.5 sm:left-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition hover:bg-black/75"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </>
        )}
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-4 space-y-2 sm:space-y-3">
        <div className="space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-medium text-[var(--accent)]">
              {DEPARTMENT_TRANSLATIONS[product.department]?.[locale]?.label || product.department}
            </span>
          </div>
          <Link href={productHref}>
            <h3 className="text-xs sm:text-base font-bold text-[var(--fg)] line-clamp-1 hover:text-[var(--accent)] transition-colors">
              {localized.title}
            </h3>
          </Link>
          <p className="text-[11px] sm:text-xs text-[var(--fg-muted)] line-clamp-1 sm:line-clamp-2 leading-snug sm:leading-relaxed">
            {localized.description}
          </p>
        </div>

        <div className="space-y-2 sm:space-y-3 pt-0.5 sm:pt-1">
          {/* Colors & Sizes preview */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1">
              {product.colors
                .filter((color) => Boolean(color.hex))
                .slice(0, 5)
                .map((color) => (
                  <span
                    key={color.name}
                    title={translateColor(color.name, locale)}
                    className="h-3 w-3 sm:h-4 sm:w-4 rounded-full border border-black/15 shadow-2xs"
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
              {product.colors.length > 0 && product.colors.every((c) => !c.hex) && (
                <span className="text-[10px] sm:text-[11px] text-[var(--fg-muted)]">
                  {product.colors.length}{" "}
                  {locale === "ar"
                    ? product.colors.length === 1 ? "لون" : "ألوان"
                    : product.colors.length === 1 ? "Color" : "Colors"}
                </span>
              )}
            </div>
            {product.sizes.length > 0 && (
              <span className="text-[10px] sm:text-[11px] text-[var(--fg-muted)]">
                {product.sizes.length}{" "}
                {locale === "ar"
                  ? product.sizes.length === 1 ? "مقاس" : "مقاسات"
                  : product.sizes.length === 1 ? "Size" : "Sizes"}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-1 pt-1.5 sm:pt-2 border-t border-[var(--border)]">
            <div className="flex flex-col">
              <div className="text-sm sm:text-base font-extrabold text-[var(--fg)] leading-tight">
                {Object.keys(product.sizePrices || {}).length > 1 && (
                  <span className="text-[10px] sm:text-xs font-medium text-[var(--fg-muted)] me-1">
                    {t.fromPrice}
                  </span>
                )}
                {product.price.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}{" "}
                <span className="text-[10px] sm:text-xs font-medium text-[var(--fg-muted)]">
                  {getCurrencyLabel(locale, storeConfig.currencyLabel)}
                </span>
              </div>
              {discountPct > 0 && product.compareAtPrice && (
                <span className="text-[10px] sm:text-[11px] text-[var(--fg-muted)] line-through">
                  {product.compareAtPrice.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}{" "}
                  {getCurrencyLabel(locale, storeConfig.currencyLabel)}
                </span>
              )}
            </div>

            <Link
              href={productHref}
              className="inline-flex items-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-[var(--fg)] transition shrink-0"
            >
              <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>{t.viewDetails}</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
