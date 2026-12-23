"use client";

import Link from "next/link";
import { Facebook, MessageCircle } from "lucide-react";
import { DEPARTMENTS } from "@/lib/constants";
import { useCart, useLocale } from "@/components/providers/AppProviders";
import { DEPARTMENT_TRANSLATIONS, getCurrencyLabel, translateArea } from "@/lib/i18n";
import { getDepartmentSlug, localizePath } from "@/lib/seo";

export function StoreFooter() {
  const { storeConfig: cfg } = useCart();
  const { locale, isRtl, t } = useLocale();
  const policies = [
    ["shipping", isRtl ? "الشحن والتوصيل" : "Shipping & Delivery"],
    ["returns", isRtl ? "الاستبدال والاسترجاع" : "Returns & Exchanges"],
    ["privacy", isRtl ? "الخصوصية" : "Privacy Policy"],
    ["terms", isRtl ? "الشروط والأحكام" : "Terms & Conditions"],
  ];
  return <footer className="mt-auto border-t border-[var(--border)] bg-[var(--bg-subtle)]">
    <div className="page-wrap py-12 lg:py-16">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="space-y-4">
          <p className="display-font text-3xl">{t.brandShort}</p>
          <p className="max-w-sm text-sm text-[var(--fg-muted)]">{t.footerSummary}</p>
          <div className="flex flex-wrap gap-3 text-sm font-semibold text-[var(--accent)]">
            <a href={cfg.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2"><MessageCircle size={17} />WhatsApp</a>
            <a href={cfg.facebookUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2"><Facebook size={17} />{t.facebookPage}</a>
          </div>
        </div>
        <div className="space-y-3">
          <h2 className="text-lg">{t.storeDepartments}</h2>
          <ul className="space-y-2 text-sm text-[var(--fg-muted)]">
            {DEPARTMENTS.map(d => <li key={d.key}><Link className="hover:text-[var(--accent)]" href={localizePath(`/collections/${getDepartmentSlug(d.key)}`, locale)}>{DEPARTMENT_TRANSLATIONS[d.key]?.[locale]?.label || d.label}</Link></li>)}
          </ul>
        </div>
        <div className="space-y-3">
          <h2 className="text-lg">{isRtl ? "المتجر والسياسات" : "Store & Policies"}</h2>
          <ul className="space-y-2 text-sm text-[var(--fg-muted)]">
            <li><Link href={localizePath("/about", locale)}>{isRtl ? "من نحن" : "About us"}</Link></li>
            <li><Link href={localizePath("/contact", locale)}>{isRtl ? "تواصل معنا والفروع" : "Contact & Branches"}</Link></li>
            <li><Link href={localizePath("/orders", locale)}>{isRtl ? "طلباتي" : "My Orders"}</Link></li>
            <li><Link href={localizePath("/checkout", locale)}>{t.checkout}</Link></li>
            {policies.map(([path, label]) => <li key={path}><Link href={localizePath(`/policies/${path}`, locale)}>{label}</Link></li>)}
          </ul>
        </div>
        <div className="space-y-3">
          <h2 className="text-lg">{t.branchAndDelivery}</h2>
          <p className="text-sm text-[var(--fg-muted)]">{cfg.address}</p>
          <p className="text-sm text-[var(--fg-muted)]">{t.workingHours} {cfg.hours}</p>
          <p className="text-sm text-[var(--fg-muted)]">{t.deliveryZone} {cfg.allowedDeliveryAreas.map(a => translateArea(a, locale)).join(isRtl ? "، " : ", ")}</p>
          <p className="text-sm text-[var(--fg-muted)]">{t.deliveryFee} {cfg.deliveryFeeEgp} {getCurrencyLabel(locale, cfg.currencyLabel)}</p>
        </div>
      </div>
      <p className="mt-10 border-t border-[var(--border)] pt-5 text-xs text-[var(--fg-muted)]">© {new Date().getFullYear()} {t.brandFull}. {t.allRightsReserved}</p>
    </div>
  </footer>;
}
