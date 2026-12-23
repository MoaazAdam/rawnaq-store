import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { localizePath } from "@/lib/seo";
import { storefrontCopy } from "./storefront-copy";

export function PolicyArticle({ locale, path, title, children }: {
  locale: Locale; path: string; title: string; children: React.ReactNode;
}) {
  const labels = locale === "ar"
    ? ["الشحن والتوصيل", "الاستبدال والاسترجاع", "الخصوصية", "الشروط والأحكام"]
    : ["Shipping & Delivery", "Returns & Exchanges", "Privacy", "Terms & Conditions"];
  const paths = ["shipping", "returns", "privacy", "terms"];
  return <div className="space-y-6">
    <h1 className="text-3xl sm:text-4xl">{title}</h1>
    <div className="grid gap-8 md:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label={storefrontCopy(locale).policies} className="flex flex-wrap gap-2 md:flex-col md:items-start">
        {paths.map((item, i) => <Link key={item} href={localizePath(`/policies/${item}`, locale)}
          aria-current={path === item ? "page" : undefined}
          className={`rounded-lg px-3 py-2 text-sm ${path === item ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]" : "text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)]"}`}>{labels[i]}</Link>)}
      </nav>
      <article className="policy-body min-w-0 space-y-6 text-base text-[var(--fg-muted)]">{children}</article>
    </div>
  </div>;
}
