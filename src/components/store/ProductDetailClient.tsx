"use client";

import { useEffect, useRef, useState } from "react";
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
  Heart,
  Maximize2,
} from "lucide-react";
import { OverlayDialog } from "@/components/ui/OverlayDialog";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SizeGuide } from "./SizeGuide";
import { storefrontCopy } from "./storefront-copy";
import {
  getProductCompareAtPrice,
  getProductUnitPrice,
  type ProductDTO,
} from "@/lib/products";
import { getDiscountPercent } from "@/lib/inventory";
import {
  DEPARTMENT_TRANSLATIONS,
  getCurrencyLabel,
  localizeProduct,
  translateArea,
  translateColor,
} from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/media";
import { getDepartmentSlug, getProductFaqs, localizePath } from "@/lib/seo";
import { useCart, useLocale } from "@/components/providers/AppProviders";
import { useWishlist } from "@/components/providers/WishlistProvider";

export function ProductDetailClient({ product }: { product: ProductDTO }) {
  const { addItem, setDrawerOpen, storeConfig } = useCart();
  const { locale, isRtl, t } = useLocale();
  const wishlist = useWishlist();
  const localized = localizeProduct(product, locale);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0] || "");
  const [selectedColorName, setSelectedColorName] = useState<string>(
    product.colors[0]?.name || ""
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sticky, setSticky] = useState(false);
  const purchaseRef = useRef<HTMLDivElement>(null);
  const c = storefrontCopy(locale);
  useEffect(() => {
    const update = () => {
      const rect = purchaseRef.current?.getBoundingClientRect();
      setSticky(Boolean(rect && rect.bottom < 60 && window.innerWidth < 1024));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);

  const selectedColorObj =
    product.colors.find((c) => c.name === selectedColorName) || product.colors[0];

  const images = product.images;
  const currentImage = optimizeImageUrl(images[activeImageIdx]?.url, 1000);
  const hasSizes = product.sizes.length > 0;
  const hasColors = product.colors.length > 0;
  const activePrice = getProductUnitPrice(product, hasSizes ? selectedSize : undefined);
  const compareAtPrice = getProductCompareAtPrice(product, hasSizes ? selectedSize : undefined);
  const discountPct = getDiscountPercent(activePrice, compareAtPrice);
  const departmentSlug = getDepartmentSlug(product.department);
  const departmentLabel =
    DEPARTMENT_TRANSLATIONS[product.department]?.[locale]?.label || product.department;
  const productFaqs = getProductFaqs(product, storeConfig, locale);
  const areasList = storeConfig.allowedDeliveryAreas
    .map((a) => translateArea(a, locale))
    .join(isRtl ? "، " : ", ");

  // Live Variant Stock lookup
  const activeVariant = product.variants.find(
    (v) =>
      v.size === (hasSizes ? selectedSize : "") &&
      v.color === (hasColors ? selectedColorObj?.name || "" : "")
  );
  const variantStock = activeVariant ? activeVariant.stockQuantity : null;
  const lowThreshold = activeVariant ? activeVariant.lowStockThreshold : 3;
  const isVariantSoldOut = variantStock !== null && variantStock <= 0;
  const isLowStock = variantStock !== null && variantStock > 0 && variantStock <= lowThreshold;
  const canPurchase = product.inStock && !isVariantSoldOut && (product.variants.length === 0 || Boolean(activeVariant));
  const maxAllowedQty =
    variantStock !== null
      ? Math.max(1, Math.min(product.maxOrderQuantity, variantStock))
      : product.maxOrderQuantity;
  const isWished = wishlist.has(product.id);

  const handleAddToCart = () => {
    if (!canPurchase) return;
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
        selectedColorHex: selectedColorObj?.hex || undefined,
        maxOrderQuantity: maxAllowedQty,
      },
      Math.min(quantity, maxAllowedQty)
    );

    if (result.ok) {
      setDrawerOpen(true);
    }
  };

  return (
    <div className="page-wrap space-y-10 py-8 pb-24 lg:pb-8">
      <Breadcrumbs label={isRtl ? "مسار التنقل" : "Breadcrumb"} items={[
        { label: isRtl ? "الرئيسية" : "Home", href: localizePath("/", locale) },
        { label: departmentLabel, href: localizePath(`/collections/${departmentSlug}`, locale) },
        { label: localized.title },
      ]} />

      <article className="grid grid-cols-1 gap-8 lg:grid-cols-[1.22fr_1fr] lg:gap-12">
        {/* Interactive Multi-Image Gallery */}
        <div className="space-y-3" tabIndex={images.length > 1 ? 0 : undefined} onKeyDown={e => {
          if (images.length <= 1 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
          e.preventDefault();
          const step = (e.key === "ArrowRight") !== isRtl ? 1 : -1;
          setImgFailed(false); setActiveImageIdx(i => (i + step + images.length) % images.length);
        }}>
          <div className="relative w-full overflow-hidden rounded-[4px] border border-[var(--border)] bg-[var(--bg-subtle)]">
            {!imgFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentImage}
                alt={
                  locale === "ar"
                    ? images[activeImageIdx]?.alt || `${localized.title} — ${localized.categoryType}`
                    : `${localized.title} — ${localized.categoryType}`
                }
                width={800}
                height={1000}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onError={() => setImgFailed(true)}
                className="block h-auto w-full"
              />
            ) : (
              <img src="/images/placeholder-product.svg" alt={localized.title} className="block h-auto w-full" />
            )}

            <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5">
              <span
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold border backdrop-blur-md ${
                  canPurchase
                    ? "bg-emerald-950/80 text-emerald-100 border-emerald-400/30"
                    : "bg-rose-950/85 text-rose-100 border-rose-400/30"
                }`}
              >
                {canPurchase
                  ? locale === "ar" ? "متوفر الآن" : "In Stock"
                  : locale === "ar" ? "نفد / غير متوفر" : "Sold Out"}
              </span>
              {discountPct > 0 && (
                <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-extrabold text-white shadow">
                  {isRtl ? `خصم ${discountPct}%` : `${discountPct}% OFF`}
                </span>
              )}
            </div>

            {images.length > 0 && <button type="button" aria-label={c.zoom} onClick={() => setZoomOpen(true)} className="absolute bottom-3 end-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[var(--fg)]"><Maximize2 size={18} /></button>}
            {images.length > 1 && <p className="absolute bottom-3 inset-x-0 mx-auto w-fit rounded bg-[var(--bg)] px-2 text-center text-sm text-[var(--fg-muted)]" aria-live="polite"><bdi>{activeImageIdx + 1} / {images.length}</bdi></p>}
          <OverlayDialog open={zoomOpen} onClose={() => setZoomOpen(false)} title={localized.title} closeLabel={c.close} className="zoom-dialog">
            <img src={currentImage} alt={localized.title} className="max-h-[75dvh] w-full object-contain" />
          </OverlayDialog>
          {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setImgFailed(false);
                    setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
                  }}
                  aria-label={isRtl ? "الصورة السابقة" : "Previous image"}
                  className="absolute start-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80 transition"
                >
                  {isRtl ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImgFailed(false);
                    setActiveImageIdx((prev) => (prev + 1) % images.length);
                  }}
                  aria-label={isRtl ? "الصورة التالية" : "Next image"}
                  className="absolute end-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80 transition"
                >
                  {isRtl ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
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
                  aria-label={isRtl ? `عرض الصورة ${idx + 1}` : `View image ${idx + 1}`}
                  aria-pressed={idx === activeImageIdx}
                  onClick={() => {
                    setImgFailed(false);
                    setActiveImageIdx(idx);
                  }}
                  className={`aspect-square overflow-hidden rounded-xl border-2 transition ${
                    idx === activeImageIdx
                      ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/25"
                      : "border-[var(--border)] opacity-75 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={optimizeImageUrl(img.url, 240)}
                    alt={locale === "ar" ? img.alt : `${localized.title} (${idx + 1})`}
                    width={160}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Selection */}
        <div className="space-y-6">
          <div className="space-y-2 border-b border-[var(--border)] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={localizePath(`/collections/${departmentSlug}`, locale)}
                  className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)] hover:opacity-90 transition"
                >
                  {departmentLabel}
                </Link>
                <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
                  {localized.categoryType}
                </span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)] pt-1">
              {localized.title}
            </h1>

            <div className="flex flex-wrap items-baseline gap-3 pt-2">
              <span className="text-3xl font-extrabold text-[var(--fg)]">
                {activePrice.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}
              </span>
              <span className="text-base font-semibold text-[var(--fg-muted)]">
                {getCurrencyLabel(locale, storeConfig.currencyLabel)}
              </span>
              {discountPct > 0 && compareAtPrice && (
                <span className="text-lg text-[var(--fg-muted)] line-through">
                  {compareAtPrice.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}{" "}
                  {getCurrencyLabel(locale, storeConfig.currencyLabel)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-[var(--fg-muted)] leading-relaxed whitespace-pre-line">
            {localized.description}
          </p>

          {/* Colors (no dot when hex is empty) */}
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
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedColorName(color.name);
                        setQuantity(1);
                        setImgFailed(false);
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

          {/* Dynamic Sizes with variant stock check */}
          {hasSizes && (
            <div className="space-y-2.5">
              <div className="text-sm font-bold text-[var(--fg)]">
                {locale === "ar" ? "المقاس المختار:" : "Selected Size:"}{" "}
                <span className="text-[var(--accent)]">{selectedSize}</span>
                <span className="ms-3"><SizeGuide sizes={product.sizes} /></span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {product.sizes.map((size) => {
                  const active = size === selectedSize;
                  const v = product.variants.find(
                    (vr) => vr.size === size && vr.color === (hasColors ? selectedColorObj?.name || "" : "")
                  );
                  const soldOut = product.variants.length > 0 && (!v || v.stockQuantity <= 0);
                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={active}
                      disabled={soldOut}
                      onClick={() => {
                        setSelectedSize(size);
                        setQuantity(1);
                      }}
                      className={`min-w-12 rounded-xl border px-4 py-2 text-sm font-bold transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                          : soldOut
                            ? "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)] line-through opacity-60"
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

          {/* Stock urgency cue */}
          {isVariantSoldOut && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
              {isRtl ? "هذا المقاس/اللون نفد حالياً — اختر خياراً آخر." : "This size/color is currently sold out."}
            </div>
          )}
          {isLowStock && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-200">
              {isRtl
                ? `متبقي ${variantStock} قطع فقط!`
                : `Only ${variantStock} left!`}
            </div>
          )}

          {/* Quantity + Add to Cart + Wishlist */}
          <div ref={purchaseRef} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <div className="inline-flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 sm:w-36">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={!canPurchase || quantity <= 1}
                className="p-2 text-[var(--fg)] disabled:opacity-40"
                aria-label={isRtl ? "إنقاص الكمية" : "Decrease quantity"}
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-base font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxAllowedQty, q + 1))}
                disabled={!canPurchase || quantity >= maxAllowedQty}
                className="p-2 text-[var(--fg)] disabled:opacity-40"
                aria-label={isRtl ? "زيادة الكمية" : "Increase quantity"}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!canPurchase}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition shadow-sm ${
                canPurchase
                  ? "bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90"
                  : "bg-[var(--bg-subtle)] text-[var(--fg-muted)] cursor-not-allowed border border-[var(--border)]"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{canPurchase ? t.addToCart : isRtl ? "نفد" : "Sold Out"}</span>
            </button>

            <button
              type="button"
              onClick={() => void wishlist.toggle(product.id)}
              aria-pressed={isWished}
              aria-label={isWished ? (isRtl ? "إزالة من المفضلة" : "Remove from wishlist") : (isRtl ? "إضافة للمفضلة" : "Add to wishlist")}
              className={`inline-flex items-center justify-center rounded-xl border px-4 py-3.5 transition ${
                isWished
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-600"
                  : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg)] hover:border-rose-400"
              }`}
            >
              <Heart className={`w-5 h-5 ${isWished ? "fill-current" : ""}`} />
            </button>
          </div>

          <p className="text-xs text-[var(--fg-muted)]">
            {t.maxQtyNote} {maxAllowedQty} {t.piecesPerOrder}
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
                  {t.deliveryDescPrefix} {areasList}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>
              {locale === "ar"
                ? "استبدال واسترجاع مرن خلال 14 يوماً."
                : "Easy 14-day returns and exchanges."}
            </span>
          </div>
        </div>
      </article>
      {sticky && <div className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[var(--border)] bg-white p-3 lg:hidden">
        <span className="font-semibold tabular-nums">{activePrice.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")} {getCurrencyLabel(locale, storeConfig.currencyLabel)}</span>
        <button type="button" className="ui-button ui-primary" disabled={!canPurchase} onClick={handleAddToCart}><ShoppingBag size={17} />{canPurchase ? t.addToCart : t.outOfStock}</button>
      </div>}

      {/* Structured Specifications & Product Q&A */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[var(--border)] pt-8">
        <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--fg)]">
            {isRtl ? "مواصفات المنتج وتفاصيل التوفر" : "Product Specifications & Availability"}
          </h2>
          <dl className="divide-y divide-[var(--border)] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--fg-muted)]">{isRtl ? "القسم" : "Department"}</dt>
              <dd className="font-semibold text-[var(--fg)]">{departmentLabel}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--fg-muted)]">{isRtl ? "التصنيف" : "Category"}</dt>
              <dd className="font-semibold text-[var(--fg)]">{localized.categoryType}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--fg-muted)]">{isRtl ? "حالة التوفر" : "Availability"}</dt>
              <dd className="font-semibold text-[var(--fg)]">
                {product.inStock ? t.inStock : t.outOfStock}
              </dd>
            </div>
            {hasSizes && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[var(--fg-muted)]">{isRtl ? "المقاسات" : "Sizes"}</dt>
                <dd className="font-semibold text-[var(--fg)] text-end">
                  {product.sizes.join(isRtl ? "، " : ", ")}
                </dd>
              </div>
            )}
            {hasColors && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[var(--fg-muted)]">{isRtl ? "الألوان" : "Colors"}</dt>
                <dd className="font-semibold text-[var(--fg)] text-end">
                  {product.colors.map((c) => translateColor(c.name, locale)).join(isRtl ? "، " : ", ")}
                </dd>
              </div>
            )}
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--fg-muted)]">{isRtl ? "نطاق التوصيل" : "Delivery Coverage"}</dt>
              <dd className="font-semibold text-[var(--fg)] text-end">{areasList}</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--fg)]">
            {isRtl ? "أسئلة شائعة حول المنتج" : "Quick Product Q&A"}
          </h2>
          <div className="space-y-3">
            {productFaqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-[var(--fg)]">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
