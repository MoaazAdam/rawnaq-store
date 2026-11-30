"use client";

import Link from "next/link";
import { ShoppingBag, PackageSearch, Menu, X, Store, Globe, LogOut } from "lucide-react";
import { useState } from "react";
import { useCart, useCustomerAuth, useLocale } from "@/components/providers/AppProviders";
import { DEPARTMENTS } from "@/lib/constants";
import { DEPARTMENT_TRANSLATIONS } from "@/lib/i18n";
import { GoogleLogo } from "./GoogleOneTapCorner";

export function StoreHeader() {
  const { totalCount, setDrawerOpen } = useCart();
  const { customer, signInWithGoogle, signOutCustomer } = useCustomerAuth();
  const { locale, setLocale, t } = useLocale();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden rounded-lg p-2 border border-[var(--border)] text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
              aria-label="فتح القائمة"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm">
                <Store className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <span className="block text-base sm:text-lg font-bold tracking-tight text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                  {t.brandShort}
                </span>
                <span className="block text-[11px] text-[var(--fg-muted)]">
                  {t.brandTagline}
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <Link
              href="/#catalog"
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
            >
              {t.allProducts}
            </Link>
            {DEPARTMENTS.map((dept) => (
              <Link
                key={dept.key}
                href={`/?department=${dept.key}#catalog`}
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
              >
                {DEPARTMENT_TRANSLATIONS[dept.key]?.[locale]?.label || dept.label}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
              aria-label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-2.5 sm:px-3 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{locale === "ar" ? "EN" : "عربي"}</span>
            </button>

            {customer ? (
              <div className="hidden sm:inline-flex items-center gap-1.5">
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
                >
                  <PackageSearch className="w-4 h-4 text-[var(--accent)]" />
                  <span>{locale === "ar" ? "طلباتي" : "My Orders"}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void signOutCustomer()}
                  title={locale === "ar" ? `تسجيل الخروج (${customer.email})` : `Sign out (${customer.email})`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-2.5 py-2 text-xs font-semibold text-[var(--fg-muted)] hover:text-rose-500 hover:bg-[var(--bg-subtle)] transition"
                >
                  <span className="max-w-20 truncate">{customer.name.split(" ")[0]}</span>
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
                >
                  <GoogleLogo className="w-3.5 h-3.5" />
                  <span>{locale === "ar" ? "دخول جوجل" : "Sign in"}</span>
                </button>
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
                >
                  <PackageSearch className="w-4 h-4 text-[var(--accent)]" />
                  <span>{locale === "ar" ? "طلباتي" : "My Orders"}</span>
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.shoppingCart}
              className="relative flex items-center gap-2 rounded-xl bg-[var(--fg)] text-[var(--bg)] px-3.5 py-2 text-sm font-semibold hover:opacity-90 transition shadow-sm"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">{t.cart}</span>
              {totalCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[11px] font-bold text-[var(--accent-fg)]">
                  {totalCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[var(--border)] py-3 space-y-1">
            <Link
              href="/#catalog"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
            >
              {t.allDepartments}
            </Link>
            {DEPARTMENTS.map((dept) => (
              <Link
                key={dept.key}
                href={`/?department=${dept.key}#catalog`}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
              >
                {DEPARTMENT_TRANSLATIONS[dept.key]?.[locale]?.label || dept.label}
              </Link>
            ))}
            <Link
              href="/orders"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--accent)] hover:bg-[var(--bg-subtle)]"
            >
              <PackageSearch className="w-4 h-4" />
              <span>{locale === "ar" ? "طلباتي" : "My Orders"}</span>
            </Link>
            {customer ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signOutCustomer();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-500 hover:bg-[var(--bg-subtle)]"
              >
                <LogOut className="w-4 h-4" />
                <span>
                  {locale === "ar" ? `تسجيل الخروج (${customer.name})` : `Sign out (${customer.name})`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signInWithGoogle();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
              >
                <GoogleLogo className="w-4 h-4" />
                <span>{locale === "ar" ? "تسجيل الدخول بحساب جوجل" : "Sign in with Google"}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
