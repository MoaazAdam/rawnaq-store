"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Store,
  Truck,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { getProductUnitPrice, type ProductDTO } from "@/lib/products";
import {
  DEPARTMENT_TRANSLATIONS,
  getCurrencyLabel,
  localizeProduct,
  translateArea,
  translateColor,
} from "@/lib/i18n";
import { useCart, useLocale } from "@/components/providers/AppProviders";

export function ProductDetailClient({ product }: { product: ProductDTO }) {
  const { addItem, setDrawerOpen, storeConfig } = useCart();
  const { locale, isRtl, t } = useLocale();
  const localized = localizeProduct(product, locale);
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0] || "");
  const [selectedColorName, setSelectedColorName] = useState<string>(
    product.colors[0]?.name || ""
  );
  const [quantity, setQuantity] = useState<number>(1);

  const selectedColorObj =
    product.colors.find((c) => c.name === selectedColorName) || product.colors[0];

  const images = product.images;
  const currentImage = images[activeImageIdx]?.url || "/api/media/seed/placeholder.jpg";
  const hasSizes = product.sizes.length > 0;
  const hasColors = product.colors.length > 0;
  const activePrice = getProductUnitPrice(product, hasSizes ? selectedSize : undefined);

  const handleAddToCart = () => {
    if (!product.inStock) return;
    if ((hasSizes && !selectedSize) || (hasColors && !selectedColorObj)) return;

    const result = addItem(
      {
        productId: product.id,
        slug: product.slug,
        title: product.title,
        image: images[0]?.url || currentImage,
        price: activePrice,
        selectedSize: hasSizes ? selectedSize : "",
        selectedColor: hasColors && selectedColorObj ? selectedColorObj.name : "",
        selectedColorHex: selectedColorObj?.hex,
        maxOrderQuantity: product.maxOrderQuantity,
      },
      quantity
    );

    if (result.ok) {
      setDrawerOpen(true);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs sm:text-sm text-[var(--fg-muted)]">
        <Link href="/" className="inline-flex items-center gap-1 hover:text-[var(--fg)]">
          <BackArrow className="w-4 h-4" />
          <span>{locale === "ar" ? "الرئيسية" : "Home"}</span>
        </Link>
        <span>/</span>
        <Link
          href={`/?department=${product.department}#catalog`}
          className="hover:text-[var(--fg)]"
        >
          {DEPARTMENT_TRANSLATIONS[product.department]?.[locale]?.label || product.department}
        </Link>
        <span>/</span>
        <span className="text-[var(--fg)] font-semibold line-clamp-1">{localized.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Interactive Multi-Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg-subtle)]">
            <img
              src={currentImage}
              alt={images[activeImageIdx]?.alt || localized.title}
              className={`h-full w-full object-cover ${
                !product.inStock ? "opacity-70 grayscale-[25%]" : ""
              }`}
            />

            <span
              className={`absolute top-4 right-4 rounded-full px-3.5 py-1.5 text-xs font-bold border backdrop-blur-md ${
                product.inStock
                  ? "bg-emerald-950/80 text-emerald-100 border-emerald-400/30"
                  : "bg-rose-950/85 text-rose-100 border-rose-400/30"
              }`}
            >
              {product.inStock
                ? locale === "ar" ? "متوفر الآن" : "In Stock"
                : locale === "ar" ? "غير متوفر حالياً" : "Out of Stock"}
            </span>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length)
                  }
                  aria-label="الصورة السابقة"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80 transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((prev) => (prev + 1) % images.length)}
                  aria-label="الصورة التالية"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80 transition"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square overflow-hidden rounded-xl border-2 transition ${
                    idx === activeImageIdx
                      ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/25"
                      : "border-[var(--border)] opacity-75 hover:opacity-100"
                  }`}
                >
                  <img src={img.url} alt={img.alt} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Selection */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-[var(--border)] pb-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                {DEPARTMENT_TRANSLATIONS[product.department]?.[locale]?.label || product.department}
              </span>
              <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
                {localized.categoryType}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)] pt-1">
              {localized.title}
            </h1>

            <div className="flex items-baseline gap-2 pt-2">
              <span className="text-3xl font-extrabold text-[var(--fg)]">
                {activePrice.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}
              </span>
              <span className="text-base font-semibold text-[var(--fg-muted)]">
                {getCurrencyLabel(locale, storeConfig.currencyLabel)}
              </span>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[var(--fg-muted)] leading-relaxed whitespace-pre-line">
            {localized.description}
          </p>

          {/* Colors (hidden if product has no colors) */}
          {hasColors && (
            <div className="space-y-2.5">
              <div className="text-sm font-bold text-[var(--fg)]">
                {locale === "ar" ? "اللون المختار:" : "Selected Color:"}{" "}
                <span className="text-[var(--accent)]">
                  {selectedColorObj ? translateColor(selectedColorObj.name, locale) : ""}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.colors.map((color) => {
                  const active = color.name === selectedColorObj?.name;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => {
                        setSelectedColorName(color.name);
                        if (color.imageUrl) {
                          const idx = images.findIndex((img) => img.url === color.imageUrl);
                          if (idx !== -1) setActiveImageIdx(idx);
                        }
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)] ring-1 ring-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {color.hex && (
                        <span
                          className="h-4 w-4 rounded-full border border-black/20"
                          style={{ backgroundColor: color.hex }}
                        />
                      )}
                      <span>{translateColor(color.name, locale)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dynamic Sizes (hidden if product has no sizes) */}
          {hasSizes && (
            <div className="space-y-2.5">
              <div className="text-sm font-bold text-[var(--fg)]">
                {locale === "ar" ? "المقاس المختار:" : "Selected Size:"}{" "}
                <span className="text-[var(--accent)]">{selectedSize}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {product.sizes.map((size) => {
                  const active = size === selectedSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-12 rounded-xl border px-4 py-2 text-sm font-bold transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                          : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg)] hover:border-[var(--accent)]/60"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <div className="inline-flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 sm:w-36">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={!product.inStock || quantity <= 1}
                className="p-2 text-[var(--fg)] disabled:opacity-40"
                aria-label="إنقاص الكمية"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-base font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.min(product.maxOrderQuantity, q + 1))
                }
                disabled={!product.inStock || quantity >= product.maxOrderQuantity}
                className="p-2 text-[var(--fg)] disabled:opacity-40"
                aria-label="زيادة الكمية"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!product.inStock}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition shadow-sm ${
                product.inStock
                  ? "bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90"
                  : "bg-[var(--bg-subtle)] text-[var(--fg-muted)] cursor-not-allowed border border-[var(--border)]"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                {product.inStock ? t.addToCart : t.unavailableNow}
              </span>
            </button>
          </div>

          <p className="text-xs text-[var(--fg-muted)]">
            {t.maxQtyNote} {product.maxOrderQuantity} {t.piecesPerOrder}
          </p>

          {/* Fulfillment Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--border)]">
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
              <Store className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-[var(--fg)]">{t.pickupTitle}</div>
                <div className="text-[var(--fg-muted)]">{t.pickupDesc}</div>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
              <Truck className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-[var(--fg)]">
                  {t.deliveryTitle} ({storeConfig.deliveryFeeEgp}{" "}
                  {getCurrencyLabel(locale, storeConfig.currencyLabel)})
                </div>
                <div className="text-[var(--fg-muted)]">
                  {t.deliveryDescPrefix}{" "}
                  {storeConfig.allowedDeliveryAreas
                    .map((a) => translateArea(a, locale))
                    .join(isRtl ? "، " : ", ")}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>
              {locale === "ar"
                ? "أتمم طلبك مباشرة باسمك ورقم هاتفك فقط."
                : "Complete your order directly using just your name and phone number."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
