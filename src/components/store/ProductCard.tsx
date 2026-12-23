"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { getProductUnitPrice, getProductCompareAtPrice, type ProductDTO } from "@/lib/products";
import { getDiscountPercent } from "@/lib/inventory";
import { DEPARTMENT_TRANSLATIONS, formatCurrency, localizeProduct, translateColor } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/media";
import { localizePath } from "@/lib/seo";
import { useCart, useLocale } from "@/components/providers/AppProviders";
import { useWishlist } from "@/components/providers/WishlistProvider";
import { storefrontCopy } from "./storefront-copy";

export function ProductCard({ product, priority = false }: { product: ProductDTO; priority?: boolean }) {
  const { storeConfig } = useCart();
  const { locale, isRtl, t } = useLocale();
  const wishlist = useWishlist();
  const c = storefrontCopy(locale);
  const localized = localizeProduct(product, locale);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState(false);
  const [imageFit, setImageFit] = useState<{ src: string; cover: boolean } | null>(null);
  const images = product.images;
  const current = hover && index === 0 && images.length > 1 ? 1 : index;
  const src = failed || !images[current]?.url ? "/images/placeholder-product.svg" : optimizeImageUrl(images[current].url, 700);
  const cover = imageFit?.src === src && imageFit.cover;
  const href = localizePath(`/products/${product.slug}`, locale);
  const pricedSizes = product.sizes.map(size => ({ size, price: getProductUnitPrice(product, size) }));
  const lowest = pricedSizes.reduce<{ size: string; price: number } | null>((best, item) => !best || item.price < best.price ? item : best, null);
  const displayPrice = lowest?.price ?? product.price;
  const comparePrice = getProductCompareAtPrice(product, lowest?.size);
  const discount = getDiscountPercent(displayPrice, comparePrice);
  const wished = wishlist.has(product.id);
  const changeImage = (step: number) => {
    setHover(false); setFailed(false);
    setIndex(i => (i + step + images.length) % images.length);
  };
  return (
    <article className="group min-w-0">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[4px] bg-[var(--bg-subtle)]"
        onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setFailed(false); }}>
        <Link href={href} className="block h-full w-full">
          <img src={src} alt={localized.title} width={600} height={750} loading={priority ? "eager" : "lazy"}
            onLoad={event => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              const ratio = naturalWidth / naturalHeight;
              setImageFit({ src, cover: naturalHeight > 0 && Math.abs(ratio / (4 / 5) - 1) <= 0.05 });
            }}
            onError={() => setFailed(true)} className={`h-full w-full ${cover ? "object-cover transition-transform duration-[220ms] group-hover:scale-[1.02]" : "object-contain"}`} />
        </Link>
        <button type="button" aria-pressed={wished} aria-label={wished ? (isRtl ? "إزالة من المفضلة" : "Remove from wishlist") : (isRtl ? "إضافة للمفضلة" : "Add to wishlist")}
          onClick={() => void wishlist.toggle(product.id)}
          className={`absolute end-2 top-2 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-white ${wished ? "text-[var(--danger)]" : "text-[var(--fg)]"}`}>
          <Heart size={19} className={wished ? "fill-current" : ""} />
        </button>
        {(discount > 0 || !product.inStock) && <div className="absolute start-2 top-3 flex flex-col items-start gap-1">
          {discount > 0 && <span className="rounded-full bg-[var(--danger)] px-2.5 py-1 text-xs font-semibold text-white">{isRtl ? `خصم ${discount}%` : `${discount}% off`}</span>}
          {!product.inStock && <span className="rounded-full bg-[var(--fg)] px-2.5 py-1 text-xs text-white">{t.outOfStock}</span>}
        </div>}
        {images.length > 1 && <div className="absolute inset-x-2 bottom-2 flex justify-between opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button type="button" aria-label={c.previous} onClick={() => changeImage(-1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[var(--fg)]">{isRtl ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
          <button type="button" aria-label={c.next} onClick={() => changeImage(1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[var(--fg)]">{isRtl ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}</button>
        </div>}
      </div>
      <div className="space-y-1.5 pt-3">
        <p className="text-xs font-medium text-[var(--fg-muted)]">{DEPARTMENT_TRANSLATIONS[product.department]?.[locale]?.label || product.department} · {localized.categoryType}</p>
        <Link href={href} className="block hover:text-[var(--accent)]"><h3 className="text-lg">{localized.title}</h3></Link>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold tabular-nums">{new Set(pricedSizes.map(item => item.price)).size > 1 && <span className="me-1 text-xs font-normal">{t.fromPrice}{" "}</span>}{formatCurrency(displayPrice, locale, storeConfig.currencyLabel)}</span>
          {discount > 0 && comparePrice && <del className="text-sm text-[var(--fg-muted)]">{formatCurrency(comparePrice, locale, storeConfig.currencyLabel)}</del>}
        </div>
        {product.colors.some(color => color.hex) && <div className="flex flex-wrap gap-1.5 pt-1">
          {product.colors.filter(color => color.hex).map(color => <span key={color.name} role="img" aria-label={translateColor(color.name, locale)} title={translateColor(color.name, locale)} className="h-4 w-4 rounded-full border border-black/20" style={{ backgroundColor: color.hex }} />)}
        </div>}
      </div>
    </article>
  );
}
