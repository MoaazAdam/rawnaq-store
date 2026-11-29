"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Store,
  Truck,
  Ban,
  LogOut,
  ExternalLink,
  Globe,
} from "lucide-react";
import { useAdminLocale } from "@/components/providers/AppProviders";

export function AdminShell({
  adminName,
  adminEmail,
  children,
}: {
  adminName: string;
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { adminLocale, isAdminRtl, setAdminLocale } = useAdminLocale();

  const navItems = [
    { href: "/admin", label: isAdminRtl ? "نظرة عامة" : "Overview", icon: LayoutDashboard },
    { href: "/admin/products", label: isAdminRtl ? "إدارة المنتجات" : "Products", icon: Package },
    { href: "/admin/reservations", label: isAdminRtl ? "متابعة الحجوزات" : "Pickups", icon: Store },
    { href: "/admin/delivery", label: isAdminRtl ? "متابعة طلبات التوصيل" : "Deliveries", icon: Truck },
    { href: "/admin/cancelled", label: isAdminRtl ? "الطلبات الملغية" : "Cancelled", icon: Ban },
  ];

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg)] text-[var(--fg)]">
      {/* Sidebar */}
      <aside
        className={`w-full lg:w-64 shrink-0 border-b lg:border-b-0 border-[var(--border)] bg-[var(--bg-elevated)] p-4 lg:p-5 flex flex-col justify-between gap-6 ${
          isAdminRtl ? "lg:border-l" : "lg:border-r"
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <Link href="/admin" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold">
                  {isAdminRtl ? "رَونق — Rawnaq" : "Rawnaq — رَونق"}
                </div>
                <div className="text-[11px] text-[var(--fg-muted)]">
                  {isAdminRtl ? "لوحة التحكم الإدارية" : "Admin Dashboard"}
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setAdminLocale(adminLocale === "ar" ? "en" : "ar")}
              aria-label={isAdminRtl ? "Switch Admin to English" : "تحويل لوحة التحكم للعربية"}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-1 text-[11px] font-bold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
            >
              <Globe className="w-3 h-3 text-[var(--accent)]" />
              <span>{isAdminRtl ? "EN" : "عربي"}</span>
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm"
                      : "text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block space-y-3 border-t border-[var(--border)] pt-4">
          <div className="text-xs space-y-0.5">
            <div className="font-bold text-[var(--fg)]">
              {!isAdminRtl && adminName.includes("تجريبي") ? "Rawnaq Demo Admin" : adminName}
            </div>
            <div className="text-[var(--fg-muted)] truncate" dir="ltr">
              {adminEmail}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/"
              target="_blank"
              className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-subtle)] transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isAdminRtl ? "معاينة المتجر" : "Preview Store"}</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isAdminRtl ? "تسجيل الخروج" : "Sign Out"}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <div className="lg:hidden flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs">
          <span className="font-semibold text-[var(--fg-muted)]" dir="ltr">
            {adminEmail}
          </span>
          <div className="flex items-center gap-3">
            <Link href="/" target="_blank" className="text-[var(--accent)] font-semibold">
              {isAdminRtl ? "المتجر" : "Store"}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-rose-500 font-semibold"
            >
              {isAdminRtl ? "خروج" : "Sign Out"}
            </button>
          </div>
        </div>

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">{children}</main>
      </div>
    </div>
  );
}
