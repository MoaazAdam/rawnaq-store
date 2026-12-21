import type { Metadata } from "next";
import Link from "next/link";
import { getPublicStoreConfig } from "@/lib/config";
import { getServerLocale } from "@/lib/i18n-server";
import { buildAlternates, localizePath } from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const cfg = getPublicStoreConfig();
  return {
    title:
      locale === "ar"
        ? `سياسة الاستبدال والاسترجاع | ${cfg.storeName}`
        : `Returns & Exchanges Policy | ${cfg.storeName}`,
    alternates: buildAlternates("/policies/returns", locale),
  };
}

export default async function ReturnsPolicyPage() {
  const locale = await getServerLocale();
  const isAr = locale === "ar";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h1 className="text-3xl font-extrabold text-[var(--fg)]">
          {isAr ? "سياسة الاستبدال والاسترجاع" : "Returns & Exchanges Policy"}
        </h1>
        <article className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-[var(--fg-muted)]">
          <h2 className="text-base font-bold text-[var(--fg)]">
            {isAr ? "مدة الاستبدال والاسترجاع: 14 يوماً" : "14-Day Return & Exchange Window"}
          </h2>
          <p>
            {isAr
              ? "يحق للعميل طلب إرجاع أو استبدال المقاس أو اللون خلال 14 يوماً من تاريخ استلام أو تسليم الطلب، بشرط أن تكون القطع بحالتها الأصلية وغير مستخدمة."
              : "Customers may request a return or size/color exchange within 14 days of order pickup or delivery, provided items are unused and in original condition."}
          </p>
          <h2 className="text-base font-bold text-[var(--fg)]">
            {isAr ? "طريقة تقديم الطلب" : "How to Submit a Request"}
          </h2>
          <p>
            {isAr
              ? "ادخل إلى صفحة «طلباتي» واختر الطلب المكتمل ثم اضغط على «طلب إرجاع / استبدال» لتحديد القطع والسبب والمقاس أو اللون البديل."
              : "Visit your Orders page, locate the completed order, and click Request Return / Exchange to choose items, reason, and replacement size/color."}
          </p>
          <p>
            {isAr
              ? "عند إلغاء أو إرجاع طلب مدفوع إلكترونياً، تتحول حالة الدفع إلى «بانتظار الاسترداد» ليقوم فريقنا باستكمال الاسترداد وإشعارك فوراً."
              : "When an online-paid order is cancelled or returned, its payment status moves to Refund Pending while our team processes and confirms the refund."}
          </p>
          <div className="pt-2">
            <Link
              href={localizePath("/orders", locale)}
              className="inline-flex rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-fg)] hover:opacity-90 transition"
            >
              {isAr ? "الانتقال إلى طلباتي" : "Go to My Orders"}
            </Link>
          </div>
        </article>
      </main>
      <StoreFooter />
    </div>
  );
}
