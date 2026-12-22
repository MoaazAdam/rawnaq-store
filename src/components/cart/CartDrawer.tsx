"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowLeft, ArrowRight } from "lucide-react";
import { useCart, useLocale } from "@/components/providers/AppProviders";
import { formatCurrency, localizeProduct, translateColor } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/media";
import { localizePath } from "@/lib/seo";

export function CartDrawer() {
  const {
    items,
    subtotal,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    storeConfig,
  } = useCart();
  const { locale, isRtl, t } = useLocale();
  const DirectionalArrow = isRtl ? ArrowLeft : ArrowRight;

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t.shoppingCart}>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={() => setDrawerOpen(false)}
      />

      {/* Drawer Panel */}
      <div
        className={`relative z-10 flex h-full w-full max-w-md flex-col bg-[var(--bg-elevated)] border-[var(--border)] shadow-2xl ${
          isRtl ? "border-r" : "border-l"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[var(--accent)]" />
            <h2 className="text-base font-bold text-[var(--fg)]">{t.shoppingCart}</h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)] transition"
            aria-label={locale === "ar" ? "إغلاق السلة" : "Close cart"}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-16 space-y-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="text-base font-semibold text-[var(--fg)]">{t.emptyCartTitle}</p>
              <p className="text-sm text-[var(--fg-muted)] max-w-xs">{t.emptyCartDesc}</p>
              <Link
                href={localizePath("/#catalog", locale)}
                onClick={() => setDrawerOpen(false)}
                className="mt-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-90 transition"
              >
                {t.browseProducts}
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const displayTitle = localizeProduct(
                { slug: item.slug, title: item.title, description: "", categoryType: "" },
                locale
              ).title;
              return (
              <div
                key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                className="flex gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3"
              >
                <Link
                  href={localizePath(`/products/${item.slug}`, locale)}
                  onClick={() => setDrawerOpen(false)}
                  className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-subtle)]"
                >
                  <img
                    src={optimizeImageUrl(item.image, 200)}
                    alt={displayTitle}
                    width={80}
                    height={80}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={localizePath(`/products/${item.slug}`, locale)}
                        onClick={() => setDrawerOpen(false)}
                        className="text-sm font-semibold text-[var(--fg)] line-clamp-1 hover:text-[var(--accent)]"
                      >
                        {displayTitle}
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          removeItem(item.productId, item.selectedSize, item.selectedColor)
                        }
                        className="text-[var(--fg-muted)] hover:text-rose-500 transition p-0.5"
                        aria-label={locale === "ar" ? "حذف المنتج" : "Remove item"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
                      {item.selectedSize && <span>{t.size}: {item.selectedSize}</span>}
                      {item.selectedSize && item.selectedColor && <span>•</span>}
                      {item.selectedColor && (
                        <span className="inline-flex items-center gap-1">
                          {item.selectedColorHex && (
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full border border-black/20"
                              style={{ backgroundColor: item.selectedColorHex }}
                            />
                          )}
                          {translateColor(item.selectedColor, locale)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)]">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(
                            item.productId,
                            item.selectedSize,
                            item.selectedColor,
                            item.quantity - 1
                          )
                        }
                        className="px-2 py-1 text-[var(--fg-muted)] hover:text-[var(--fg)]"
                        aria-label="إنقاص الكمية"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold tabular-nums text-[var(--fg)]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(
                            item.productId,
                            item.selectedSize,
                            item.selectedColor,
                            item.quantity + 1
                          )
                        }
                        disabled={
                          item.quantity >=
                          (item.maxOrderQuantity ?? storeConfig.maxItemQuantity)
                        }
                        className="px-2 py-1 text-[var(--fg-muted)] hover:text-[var(--fg)] disabled:opacity-40"
                        aria-label="زيادة الكمية"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-sm font-bold text-[var(--fg)]">
                      {formatCurrency(item.price * item.quantity, locale, storeConfig.currencyLabel)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[var(--border)] bg-[var(--bg)] p-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--fg-muted)]">{t.subtotal}</span>
              <span className="text-base font-bold text-[var(--fg)]">
                {formatCurrency(subtotal, locale, storeConfig.currencyLabel)}
              </span>
            </div>
            <p className="text-xs text-[var(--fg-muted)]">
              {locale === "ar"
                ? `يمكنك اختيار الاستلام من المحل (مجاناً) أو التوصيل (${storeConfig.deliveryFeeEgp} ${storeConfig.currencyLabel}) في الخطوة التالية.`
                : `Choose free in-store pickup or delivery (${storeConfig.deliveryFeeEgp} EGP) at checkout.`}
            </p>
            <Link
              href={localizePath("/checkout", locale)}
              onClick={() => setDrawerOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 transition shadow-sm"
            >
              <span>{t.checkout}</span>
              <DirectionalArrow className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
