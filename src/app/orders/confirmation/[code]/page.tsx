import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MapPin, Store, Truck, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { getPublicStoreConfig } from "@/lib/config";
import { ALL_ORDER_STATUS_MAP } from "@/lib/constants";
import { getServerLocale } from "@/lib/i18n-server";
import {
  formatCurrency,
  ORDER_STATUS_LABELS,
  translateArea,
  translateColor,
  UI_STRINGS,
} from "@/lib/i18n";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { CopyOrderCodeButton } from "@/components/store/CopyOrderCodeButton";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const referenceCode = decodeURIComponent(code).toUpperCase();
  const cfg = getPublicStoreConfig();
  const locale = await getServerLocale();
  const isRtl = locale === "ar";
  const t = UI_STRINGS[locale];

  const order = await prisma.order.findUnique({
    where: { referenceCode },
    include: { items: true },
  });

  if (!order) {
    notFound();
  }

  const statusMeta = ALL_ORDER_STATUS_MAP[order.status] || {
    label: order.status,
    badgeClass: "",
  };
  const statusLabel = ORDER_STATUS_LABELS[order.status]?.[locale] || statusMeta.label;

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 py-12">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-10 space-y-6 shadow-sm">
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">
              {isRtl ? "تم استلام طلبك بنجاح!" : "Order Received Successfully!"}
            </h1>
            <p className="text-sm text-[var(--fg-muted)]">
              {isRtl
                ? `شكراً لتسوقك من ${t.brandFull}. احتفظ بالرقم المرجعي لمتابعة حالة طلبك.`
                : `Thank you for shopping with ${t.brandFull}. Keep your reference code to track your order.`}
            </p>
          </div>

          {/* Reference Code Box */}
          <div className="rounded-2xl border border-dashed border-[var(--accent)]/60 bg-[var(--accent-soft)] p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--fg-muted)]">
                  {isRtl ? "الرقم المرجعي للطلب" : "Order Reference Code"}
                </div>
                <div className="text-xl font-extrabold tracking-wider font-mono text-[var(--fg)]" dir="ltr">
                  {order.referenceCode}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
                >
                  {statusLabel}
                </span>
                <CopyOrderCodeButton code={order.referenceCode} />
              </div>
            </div>
            <p className="text-xs text-[var(--fg-muted)] border-t border-[var(--accent)]/25 pt-2">
              {isRtl ? (
                <>
                  <strong>ملاحظة هامة:</strong> انسخ الرقم المرجعي للطلب واحفظه لديك لمتابعة حالة طلبك أو تعديله أو إلغائه لاحقاً من صفحة{" "}
                  <Link href="/track" className="text-[var(--accent)] font-bold underline">
                    متابعة طلب
                  </Link>
                  .
                </>
              ) : (
                <>
                  <strong>Important:</strong> Copy and save your reference code to track, update, or cancel your order anytime on the{" "}
                  <Link href="/track" className="text-[var(--accent)] font-bold underline">
                    Track Order
                  </Link>{" "}
                  page.
                </>
              )}
            </p>
          </div>

          {/* Fulfillment Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-[var(--fg)]">
                {order.orderType === "PICKUP" ? (
                  <Store className="w-4 h-4 text-[var(--accent)]" />
                ) : (
                  <Truck className="w-4 h-4 text-[var(--accent)]" />
                )}
                <span>
                  {order.orderType === "PICKUP"
                    ? isRtl ? "حجز للاستلام من المحل" : "In-Store Pickup Reservation"
                    : isRtl ? "طلب توصيل للمنزل" : "Home Delivery Order"}
                </span>
              </div>
              <p className="text-xs text-[var(--fg-muted)]">
                {isRtl ? "العميل:" : "Customer:"} {order.customerName}
              </p>
              <p className="text-xs text-[var(--fg-muted)]">
                {isRtl ? "الموبايل:" : "Phone:"} {order.customerPhone}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-[var(--fg)]">
                <MapPin className="w-4 h-4 text-[var(--accent)]" />
                <span>
                  {order.orderType === "PICKUP"
                    ? isRtl ? "عنوان المحل" : "Store Address"
                    : isRtl ? "عنوان التوصيل" : "Delivery Address"}
                </span>
              </div>
              {order.orderType === "PICKUP" ? (
                <p className="text-xs text-[var(--fg-muted)]">
                  {isRtl ? cfg.address : "Nasr City, Cairo — Main Shopping District (Demo Branch)"}
                </p>
              ) : (
                <p className="text-xs text-[var(--fg-muted)]">
                  {order.deliveryArea ? translateArea(order.deliveryArea, locale) : ""} —{" "}
                  {order.deliveryAddress}
                </p>
              )}
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[var(--fg)]">
              {isRtl ? "تفاصيل القطع" : "Order Items"}
            </h2>
            <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--bg)]">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 p-3.5 text-sm">
                  <div>
                    <div className="font-semibold text-[var(--fg)]">{item.productTitleSnapshot}</div>
                    <div className="text-xs text-[var(--fg-muted)]">
                      {item.selectedSize ? `${t.size}: ${item.selectedSize} • ` : ""}
                      {t.color}: {translateColor(item.selectedColor, locale)} •{" "}
                      {isRtl ? "الكمية:" : "Qty:"} {item.quantity}
                    </div>
                  </div>
                  <div className="font-bold text-[var(--fg)]">
                    {formatCurrency(item.unitPriceSnapshot * item.quantity, locale, cfg.currencyLabel)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-[var(--fg-muted)]">
              <span>{t.subtotal}</span>
              <span>{formatCurrency(order.subtotalAmount, locale, cfg.currencyLabel)}</span>
            </div>
            <div className="flex justify-between text-[var(--fg-muted)]">
              <span>{t.deliveryFee}</span>
              <span>
                {order.deliveryFee === 0
                  ? isRtl ? "مجاناً" : "Free"
                  : formatCurrency(order.deliveryFee, locale, cfg.currencyLabel)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[var(--border)] pt-2 text-base font-extrabold text-[var(--fg)]">
              <span>{isRtl ? "الإجمالي المطلوب" : "Total Amount"}</span>
              <span>{formatCurrency(order.totalAmount, locale, cfg.currencyLabel)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/track"
              className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 transition"
            >
              {t.trackOrderFull}
            </Link>
            <a
              href={cfg.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.askWhatsapp}</span>
            </a>
            <Link
              href="/"
              className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
            >
              {isRtl ? "العودة للمتجر" : "Back to Store"}
            </Link>
          </div>
        </div>
      </main>

      <StoreFooter />
    </div>
  );
}
