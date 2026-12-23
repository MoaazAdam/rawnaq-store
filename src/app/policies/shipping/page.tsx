import { PolicyArticle } from "@/components/store/PolicyArticle";
import type { Metadata } from "next";
import { Truck, Store, Clock } from "lucide-react";
import { getPublicStoreConfig } from "@/lib/config";
import { getServerLocale } from "@/lib/i18n-server";
import { getCurrencyLabel, translateArea } from "@/lib/i18n";
import { buildAlternates } from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const cfg = getPublicStoreConfig();
  return {
    title:
      locale === "ar"
        ? `سياسة الشحن والتوصيل | ${cfg.storeName}`
        : `Shipping & Delivery Policy | ${cfg.storeName}`,
    alternates: buildAlternates("/policies/shipping", locale),
  };
}

export default async function ShippingPolicyPage() {
  const locale = await getServerLocale();
  const isAr = locale === "ar";
  const cfg = getPublicStoreConfig();
  const currency = getCurrencyLabel(locale, cfg.currencyLabel);
  const areas = cfg.allowedDeliveryAreas
    .map((a) => translateArea(a, locale))
    .join(isAr ? "، " : ", ");

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="page-wrap section-space flex-1">
        <PolicyArticle locale={locale} path="shipping" title={isAr ? "سياسة الشحن والتوصيل" : "Shipping & Delivery Policy"}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2">
            <Store className="w-5 h-5 text-[var(--accent)]" />
            <h2 className="font-bold text-sm text-[var(--fg)]">
              {isAr ? "الاستلام من الفرع" : "In-Store Pickup"}
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              {isAr ? "مجاناً تماماً (0 ج.م) من أي فرع متاح." : "Completely free (0 EGP) at any active branch."}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2">
            <Truck className="w-5 h-5 text-[var(--accent)]" />
            <h2 className="font-bold text-sm text-[var(--fg)]">
              {isAr ? "رسوم التوصيل الثابتة" : "Flat Delivery Fee"}
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              {cfg.deliveryFeeEgp} {currency} — {areas}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2">
            <Clock className="w-5 h-5 text-[var(--accent)]" />
            <h2 className="font-bold text-sm text-[var(--fg)]">
              {isAr ? "مواعيد التجهيز" : "Preparation Time"}
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              {cfg.hours}
            </p>
          </div>
        </div>
        <div className="space-y-4">
          <p>
            {isAr
              ? `نوفر خدمة التوصيل السريع داخل المناطق التالية فقط حالياً: ${areas}، برسوم ثابتة قدرها ${cfg.deliveryFeeEgp} ${currency} للطلب الواحد.`
              : `Local doorstep delivery is currently available within: ${areas}, at a flat fee of ${cfg.deliveryFeeEgp} ${currency} per order.`}
          </p>
          <p>
            {isAr
              ? "عند اختيار «الاستلام من الفرع»، يتم حجز المنتجات باسمك مجاناً ويصلك إشعار فوري داخل حسابك بمجرد جاهزية الطلب."
              : "When choosing In-Store Pickup, your items are reserved free of charge and you receive an in-app notification once ready."}
          </p>
          <p>
            {isAr
              ? "يمكنك تعديل المقاس أو اللون أو إلغاء الطلب غير المدفوع من صفحة «طلباتي» قبل بدء خروجه للتوصيل."
              : "You can update sizes/colors or cancel unpaid orders directly from your Orders page before dispatch."}
          </p>
        </div>
        </PolicyArticle>
      </main>
      <StoreFooter />
    </div>
  );
}
