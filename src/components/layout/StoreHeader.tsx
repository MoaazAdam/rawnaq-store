"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ShoppingBag, PackageSearch, Menu, Globe, LogOut, Heart, Search, ChevronDown, UserRound } from "lucide-react";
import { useCart, useCustomerAuth, useLocale } from "@/components/providers/AppProviders";
import { useWishlist } from "@/components/providers/WishlistProvider";
import { DEPARTMENTS } from "@/lib/constants";
import { DEPARTMENT_TRANSLATIONS } from "@/lib/i18n";
import { getDepartmentSlug, localizePath } from "@/lib/seo";
import { GoogleLogo } from "./GoogleLogo";
import { NotificationsBell } from "./NotificationsBell";
import { StoreSearch } from "./StoreSearch";
import { OverlayDialog } from "@/components/ui/OverlayDialog";
import { storefrontCopy } from "@/components/store/storefront-copy";

export function StoreHeader() {
  const { totalCount, setDrawerOpen } = useCart();
  const { count } = useWishlist();
  const { customer, signInWithGoogle, signOutCustomer } = useCustomerAuth();
  const { locale, isRtl, setLocale, t } = useLocale();
  const c = storefrontCopy(locale);
  const [panel, setPanel] = useState<"departments" | "search" | "account" | "menu" | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  useEffect(() => { setPanel(null); }, [pathname]);
  useEffect(() => {
    if (!panel) return;
    const outside = (e: PointerEvent) => { if (!headerRef.current?.contains(e.target as Node)) setPanel(null); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setPanel(null); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [panel]);
  const toggle = (value: typeof panel) => setPanel(p => p === value ? null : value);
  const departmentLinks = <>
    <Link href={`${localizePath("/", locale)}#catalog`} onClick={() => setPanel(null)} className="menu-link">{t.allProducts}</Link>
    {DEPARTMENTS.map(d => <Link key={d.key} href={localizePath(`/collections/${getDepartmentSlug(d.key)}`, locale)} onClick={() => setPanel(null)} className="menu-link">{DEPARTMENT_TRANSLATIONS[d.key]?.[locale]?.label || d.label}</Link>)}
  </>;
  const accountLinks = <>
    <Link href={localizePath("/orders", locale)} onClick={() => setPanel(null)} className="menu-link"><PackageSearch size={18} />{isRtl ? "طلباتي" : "My Orders"}</Link>
    <Link href={localizePath("/wishlist", locale)} onClick={() => setPanel(null)} className="menu-link"><Heart size={18} />{isRtl ? "المفضلة" : "Wishlist"} {count > 0 && <bdi>({count})</bdi>}</Link>
    <button type="button" className="menu-link" onClick={() => { setPanel(null); if (customer) void signOutCustomer(); else void signInWithGoogle(); }}>
      {customer ? <LogOut size={18} /> : <GoogleLogo className="h-4 w-4" />}
      {customer ? (isRtl ? "تسجيل الخروج" : "Sign out") : (isRtl ? "تسجيل الدخول بجوجل" : "Sign in with Google")}
    </button>
  </>;
  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]">
      <div className="page-wrap flex h-[60px] items-center justify-between gap-2 lg:h-[72px] lg:gap-6">
        <button type="button" className="ui-icon lg:hidden" onClick={() => setPanel("menu")} aria-label={c.menu} aria-expanded={panel === "menu"}><Menu size={21} /></button>
        <Link href={localizePath("/", locale)} onClick={() => setPanel(null)} className="display-font text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">{t.brandShort}</Link>
        <nav aria-label={c.navigation} className="hidden flex-1 items-center justify-center gap-2 lg:flex">
          <div className="relative">
            <button type="button" className="ui-button hover:bg-[var(--bg-subtle)]" aria-expanded={panel === "departments"} onClick={() => toggle("departments")}>{c.departments}<ChevronDown size={16} /></button>
            {panel === "departments" && <div className="header-popover grid min-w-64">{departmentLinks}</div>}
          </div>
          <Link href={`${localizePath("/", locale)}#catalog`} onClick={() => setPanel(null)} className="ui-button hover:bg-[var(--bg-subtle)]">{t.allProducts}</Link>
        </nav>
        <div className="flex items-center gap-0.5 sm:gap-1">
          <div className="relative">
            <button type="button" className="ui-icon lg:hidden" aria-label={c.search} onClick={() => setPanel("menu")}><Search size={20} /></button>
            <button type="button" className="ui-icon hidden lg:inline-flex" aria-label={c.search} aria-expanded={panel === "search"} onClick={() => toggle("search")}><Search size={20} /></button>
            {panel === "search" && <div className="header-popover search-popover"><StoreSearch onSubmit={() => setPanel(null)} /></div>}
          </div>
          <button type="button" className="ui-button hidden px-2 xl:inline-flex" onClick={() => setLocale(isRtl ? "en" : "ar")} aria-label={isRtl ? "Switch to English" : "التبديل إلى العربية"}><Globe size={16} />{isRtl ? "EN" : "عربي"}</button>
          <div className="relative hidden lg:block">
            <button type="button" className="ui-icon" onClick={() => toggle("account")} aria-label={c.account} aria-expanded={panel === "account"}><UserRound size={20} /></button>
            {panel === "account" && <div className="header-popover min-w-56">
              {customer && <p className="px-3 py-2 text-sm text-[var(--fg-muted)]">{customer.name}</p>}
              <div className="grid">{accountLinks}</div>
              <button type="button" className="menu-link xl:hidden" onClick={() => { setLocale(isRtl ? "en" : "ar"); setPanel(null); }}><Globe size={18} />{isRtl ? "English" : "العربية"}</button>
            </div>}
          </div>
          <div className="hidden lg:block">
            <Link href={localizePath("/wishlist", locale)} aria-label={isRtl ? "المفضلة" : "Wishlist"} className="ui-icon relative"><Heart size={20} />{count > 0 && <span className="header-count">{count}</span>}</Link>
          </div>
          <div className="hidden lg:block" onClick={() => setPanel(null)}><NotificationsBell /></div>
          <button type="button" onClick={() => { setPanel(null); setDrawerOpen(true); }} aria-label={t.shoppingCart} className="ui-icon relative"><ShoppingBag size={21} />{totalCount > 0 && <span className="header-count">{totalCount}</span>}</button>
        </div>
      </div>
      <OverlayDialog open={panel === "menu"} onClose={() => setPanel(null)} side="start" title={c.menu} closeLabel={c.close}>
        <div className="space-y-4 p-4">
          <StoreSearch onSubmit={() => setPanel(null)} />
          <nav className="grid">{departmentLinks}</nav>
          <div className="grid border-t border-[var(--border)] pt-3">{accountLinks}
            <button type="button" className="menu-link" onClick={() => setLocale(isRtl ? "en" : "ar")}><Globe size={18} />{isRtl ? "English" : "العربية"}</button>
            {panel === "menu" && <NotificationsBell />}
          </div>
        </div>
      </OverlayDialog>
    </header>
  );
}
