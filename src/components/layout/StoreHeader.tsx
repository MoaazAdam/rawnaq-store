"use client";

import Link from "next/link";
import { ShoppingBag, PackageSearch, Menu, X, Store, Globe, LogOut, Heart } from "lucide-react";
import { useState } from "react";
import { useCart, useCustomerAuth, useLocale } from "@/components/providers/AppProviders";
import { useWishlist } from "@/components/providers/WishlistProvider";
import { DEPARTMENTS } from "@/lib/constants";
import { DEPARTMENT_TRANSLATIONS } from "@/lib/i18n";
import { getDepartmentSlug, localizePath } from "@/lib/seo";
import { GoogleLogo } from "./GoogleLogo";
import { NotificationsBell } from "./NotificationsBell";

export function StoreHeader() {
  const { totalCount, setDrawerOpen } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { customer, signInWithGoogle, signOutCustomer } = useCustomerAuth();
  const { locale, isRtl, setLocale, t } = useLocale();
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
              aria-label={isRtl ? "فتح القائمة" : "Toggle menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link href={localizePath("/", locale)} className="flex items-center gap-2.5 group">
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
          <nav
            aria-label={isRtl ? "التنقل الرئيسي" : "Main navigation"}
            className="hidden lg:flex items-center gap-1"
          >
            <Link
              href={`${localizePath("/", locale)}#catalog`}
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
            >
              {t.allProducts}
            </Link>
            {DEPARTMENTS.map((dept) => (
              <Link
                key={dept.key}
                href={localizePath(`/collections/${getDepartmentSlug(dept.key)}`, locale)}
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
                  href={localizePath("/orders", locale)}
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
                  href={localizePath("/orders", locale)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
                >
                  <PackageSearch className="w-4 h-4 text-[var(--accent)]" />
                  <span>{locale === "ar" ? "طلباتي" : "My Orders"}</span>
                </Link>
              </div>
            )}

            <Link
              href={localizePath("/wishlist", locale)}
              aria-label={isRtl ? "المفضلة" : "Wishlist"}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-rose-400 hover:text-rose-500 transition"
            >
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {wishlistCount > 9 ? "9+" : wishlistCount}
                </span>
              )}
            </Link>

            <NotificationsBell />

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
          <nav
            aria-label={isRtl ? "قائمة الهاتف" : "Mobile navigation"}
            className="lg:hidden border-t border-[var(--border)] py-3 space-y-1"
          >
            <Link
              href={`${localizePath("/", locale)}#catalog`}
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
            >
              {t.allDepartments}
            </Link>
            {DEPARTMENTS.map((dept) => (
              <Link
                key={dept.key}
                href={localizePath(`/collections/${getDepartmentSlug(dept.key)}`, locale)}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
              >
                {DEPARTMENT_TRANSLATIONS[dept.key]?.[locale]?.label || dept.label}
              </Link>
            ))}
            <Link
              href={localizePath("/orders", locale)}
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
          </nav>
        )}
      </div>
    </header>
  );
}
