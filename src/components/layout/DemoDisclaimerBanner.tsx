"use client";

import { Info } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAdminLocale, useLocale } from "@/components/providers/AppProviders";

export function DemoDisclaimerBanner() {
  const pathname = usePathname();
  const { locale } = useLocale();
  const { adminLocale } = useAdminLocale();
  const activeLocale = pathname.startsWith("/admin") ? adminLocale : locale;

  return (
    <div className="border-b border-amber-200 bg-amber-50 text-amber-950 text-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center font-medium sm:px-6">
        <Info className="h-3.5 w-3.5 shrink-0 text-amber-700" />
        <span>
          {activeLocale === "ar"
            ? "مشروع عرض تجريبي: جميع الأسماء، المواقع، بيانات التواصل، وتفاصيل المنتجات والطلبات المعروضة هنا افتراضية وليست حقيقية."
            : "Demo Project: All names, locations, contact details, products, and order dates shown here are fictional placeholders."}
        </span>
      </div>
    </div>
  );
}
