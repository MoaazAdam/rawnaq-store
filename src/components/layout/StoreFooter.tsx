"use client";

import Link from "next/link";
import { MapPin, Clock, MessageCircle, Facebook, Store } from "lucide-react";
import { DEPARTMENTS } from "@/lib/constants";
import { useCart, useLocale } from "@/components/providers/AppProviders";
import { DEPARTMENT_TRANSLATIONS, getCurrencyLabel, translateArea } from "@/lib/i18n";
import { getDepartmentSlug, localizePath } from "@/lib/seo";

export function StoreFooter() {
  const { storeConfig: cfg } = useCart();
  const { locale, isRtl, t } = useLocale();
  const areas = cfg.allowedDeliveryAreas
    .map((a) => translateArea(a, locale))
    .join(isRtl ? "، " : ", ");
  const addressDisplay =
    isRtl ? cfg.address : "Nasr City, Cairo — Main Shopping District (Demo Branch)";
  const hoursDisplay = isRtl ? cfg.hours : "Daily 10:00 AM – 11:00 PM";

  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Summary */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-base text-[var(--fg)]">{t.brandFull}</div>
                <div className="text-xs text-[var(--fg-muted)]">{t.brandTagline}</div>
              </div>
            </div>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">{t.footerSummary}</p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={cfg.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {t.whatsappContact}: <bdi dir="ltr">{cfg.whatsapp}</bdi>
                </span>
              </a>
              <a
                href={cfg.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
              >
                <Facebook className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{t.facebookPage}</span>
              </a>
            </div>
          </div>

          {/* Departments */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[var(--fg)]">{t.storeDepartments}</h2>
            <ul className="grid grid-cols-2 gap-2 text-sm text-[var(--fg-muted)]">
              {DEPARTMENTS.map((d) => (
                <li key={d.key}>
                  <Link
                    href={localizePath(`/collections/${getDepartmentSlug(d.key)}`, locale)}
                    className="hover:text-[var(--accent)] transition"
                  >
                    {DEPARTMENT_TRANSLATIONS[d.key]?.[locale]?.label || d.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={localizePath("/orders", locale)} className="hover:text-[var(--accent)] transition">
                  {isRtl ? "طلباتي" : "My Orders"}
                </Link>
              </li>
              <li>
                <Link href={localizePath("/checkout", locale)} className="hover:text-[var(--accent)] transition">
                  {t.checkout}
                </Link>
              </li>
            </ul>
          </div>

          {/* Store & Policies */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[var(--fg)]">
              {isRtl ? "عن المتجر والسياسات" : "Store & Policies"}
            </h2>
            <ul className="space-y-2 text-sm text-[var(--fg-muted)]">
              <li>
                <Link href={localizePath("/about", locale)} className="hover:text-[var(--accent)] transition">
                  {isRtl ? "من نحن" : "About Us"}
                </Link>
              </li>
              <li>
                <Link href={localizePath("/contact", locale)} className="hover:text-[var(--accent)] transition">
                  {isRtl ? "تواصل معنا والفروع" : "Contact & Branches"}
                </Link>
              </li>
              <li>
                <Link href={localizePath("/policies/shipping", locale)} className="hover:text-[var(--accent)] transition">
                  {isRtl ? "سياسة الشحن والتوصيل" : "Shipping & Delivery"}
                </Link>
              </li>
              <li>
                <Link href={localizePath("/policies/returns", locale)} className="hover:text-[var(--accent)] transition">
                  {isRtl ? "سياسة الاستبدال والاسترجاع" : "Returns & Exchanges"}
                </Link>
              </li>
              <li>
                <Link href={localizePath("/policies/privacy", locale)} className="hover:text-[var(--accent)] transition">
                  {isRtl ? "سياسة الخصوصية" : "Privacy Policy"}
                </Link>
              </li>
              <li>
                <Link href={localizePath("/policies/terms", locale)} className="hover:text-[var(--accent)] transition">
                  {isRtl ? "الشروط والأحكام" : "Terms & Conditions"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Branch Info */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[var(--fg)]">{t.branchAndDelivery}</h2>
            <div className="space-y-2.5 text-sm text-[var(--fg-muted)]">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1" />
                <span>{addressDisplay}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1" />
                <span>
                  {t.workingHours} {hoursDisplay}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                <span className="font-semibold text-[var(--fg)]">{t.deliveryZone} </span>
                <span>{areas}</span>
                <span className="mx-1.5">•</span>
                <span>
                  {t.deliveryFee} {cfg.deliveryFeeEgp} {getCurrencyLabel(locale, cfg.currencyLabel)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--border)] flex items-center justify-center text-xs text-[var(--fg-muted)]">
          <p>
            © {new Date().getFullYear()} {t.brandFull}. {t.allRightsReserved}
          </p>
        </div>
      </div>
    </footer>
  );
}
