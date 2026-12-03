import Link from "next/link";
import { getServerLocale } from "@/lib/i18n-server";
import { localizePath } from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";

export default async function NotFoundPage() {
  const locale = await getServerLocale();
  const isRtl = locale === "ar";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-20 text-center space-y-4">
        <div className="text-6xl font-extrabold text-[var(--accent)]">404</div>
        <h1 className="text-2xl font-bold text-[var(--fg)]">
          {isRtl ? "الصفحة غير موجودة" : "Page Not Found"}
        </h1>
        <p className="text-sm text-[var(--fg-muted)] max-w-md">
          {isRtl
            ? "عذراً، لم نتمكن من العثور على الصفحة أو المنتج المطلوب."
            : "Sorry, we couldn't find the page or product you're looking for."}
        </p>
        <Link
          href={localizePath("/", locale)}
          className="rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 transition"
        >
          {isRtl ? "العودة للصفحة الرئيسية" : "Back to Home"}
        </Link>
      </main>
      <StoreFooter />
    </div>
  );
}
