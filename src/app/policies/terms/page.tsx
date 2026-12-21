import type { Metadata } from "next";
import { getPublicStoreConfig } from "@/lib/config";
import { getServerLocale } from "@/lib/i18n-server";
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
        ? `الشروط والأحكام | ${cfg.storeName}`
        : `Terms & Conditions | ${cfg.storeName}`,
    alternates: buildAlternates("/policies/terms", locale),
  };
}

export default async function TermsPage() {
  const locale = await getServerLocale();
  const isAr = locale === "ar";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h1 className="text-3xl font-extrabold text-[var(--fg)]">
          {isAr ? "الشروط والأحكام" : "Terms & Conditions"}
        </h1>
        <article className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-[var(--fg-muted)]">
          <p>
            {isAr
              ? "باستخدامك لمتجر رَونق وتقديم طلب شراء أو حجز، فإنك توافق على تقديم بيانات تواصل صحيحة ومراجعة تفاصيل المقاس واللون والسعر قبل تأكيد الطلب."
              : "By using Rawnaq and placing a reservation or order, you agree to provide accurate contact information and verify size, color, and pricing prior to checkout."}
          </p>
          <p>
            {isAr
              ? "جميع الأسعار معروضة بالجنيه المصري وتشمل أي خصومات مفعّلة وقت الطلب. قد تخضع كوبونات الخصم لحد أدنى للطلب أو مدة صلاحية محددة."
              : "All prices are displayed in EGP. Promo codes may be subject to minimum order thresholds, usage limits, and expiration dates."}
          </p>
        </article>
      </main>
      <StoreFooter />
    </div>
  );
}
