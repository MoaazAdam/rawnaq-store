"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu } from "lucide-react";
import { OverlayDialog } from "@/components/ui/OverlayDialog";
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
  RotateCcw,
  Tag,
  Users,
  MessageSquare,
  MapPin,
  ShieldCheck,
  History,
} from "lucide-react";
import { useAdminLocale } from "@/components/providers/AppProviders";
import { ADMIN_ROLE_LABELS, type AdminRole } from "@/lib/security/roles";

export function AdminShell({
  adminName,
  adminEmail,
  adminRole = "SUPER_ADMIN",
  children,
}: {
  adminName: string;
  adminEmail: string;
  adminRole?: AdminRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { adminLocale, isAdminRtl, setAdminLocale } = useAdminLocale();

  const allNavItems: Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: AdminRole[];
  }> = [
    {
      href: "/admin",
      label: isAdminRtl ? "نظرة عامة والإحصائيات" : "Overview & Analytics",
      icon: LayoutDashboard,
      roles: ["SUPER_ADMIN", "ORDER_MANAGER", "INVENTORY_MANAGER"],
    },
    {
      href: "/admin/products",
      label: isAdminRtl ? "المنتجات والمخزون" : "Products & Inventory",
      icon: Package,
      roles: ["SUPER_ADMIN", "INVENTORY_MANAGER"],
    },
    {
      href: "/admin/reservations",
      label: isAdminRtl ? "حجوزات الفروع" : "In-Store Pickups",
      icon: Store,
      roles: ["SUPER_ADMIN", "ORDER_MANAGER"],
    },
    {
      href: "/admin/delivery",
      label: isAdminRtl ? "طلبات التوصيل" : "Delivery Orders",
      icon: Truck,
      roles: ["SUPER_ADMIN", "ORDER_MANAGER"],
    },
    {
      href: "/admin/cancelled",
      label: isAdminRtl ? "الطلبات الملغية" : "Cancelled Orders",
      icon: Ban,
      roles: ["SUPER_ADMIN", "ORDER_MANAGER"],
    },
    {
      href: "/admin/returns",
      label: isAdminRtl ? "المرتجعات والاستبدال" : "Returns & Exchanges",
      icon: RotateCcw,
      roles: ["SUPER_ADMIN", "ORDER_MANAGER"],
    },
    {
      href: "/admin/coupons",
      label: isAdminRtl ? "الكوبونات والعروض" : "Coupons & Discounts",
      icon: Tag,
      roles: ["SUPER_ADMIN"],
    },
    {
      href: "/admin/customers",
      label: isAdminRtl ? "العملاء" : "Customers CRM",
      icon: Users,
      roles: ["SUPER_ADMIN", "ORDER_MANAGER"],
    },
    {
      href: "/admin/messages",
      label: isAdminRtl ? "رسائل التواصل" : "Contact Inbox",
      icon: MessageSquare,
      roles: ["SUPER_ADMIN", "ORDER_MANAGER"],
    },
    {
      href: "/admin/branches",
      label: isAdminRtl ? "الفروع" : "Branches",
      icon: MapPin,
      roles: ["SUPER_ADMIN"],
    },
    {
      href: "/admin/team",
      label: isAdminRtl ? "الفريق والصلاحيات" : "Team & Roles",
      icon: ShieldCheck,
      roles: ["SUPER_ADMIN"],
    },
    {
      href: "/admin/audit-log",
      label: isAdminRtl ? "سجل النشاط" : "Audit Log",
      icon: History,
      roles: ["SUPER_ADMIN"],
    },
  ];

  const navItems = allNavItems.filter((item) => item.roles.includes(adminRole));
  const roleLabel = ADMIN_ROLE_LABELS[adminRole]?.[adminLocale] || adminRole;

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const [menuOpen, setMenuOpen] = useState(false);
  const groups = [
    { title: isAdminRtl ? "عام" : "General", paths: ["/admin", "/admin/products"] },
    { title: isAdminRtl ? "الطلبات" : "Orders", paths: ["/admin/reservations", "/admin/delivery", "/admin/cancelled", "/admin/returns"] },
    { title: isAdminRtl ? "المتجر" : "Store", paths: ["/admin/coupons", "/admin/customers", "/admin/messages", "/admin/branches"] },
    { title: isAdminRtl ? "الإدارة" : "Administration", paths: ["/admin/team", "/admin/audit-log"] },
  ];
  const navigation = <nav aria-label={isAdminRtl ? "تنقل الإدارة" : "Admin navigation"} className="space-y-5">
    {groups.map(group => {
      const items = navItems.filter(item => group.paths.includes(item.href));
      if (!items.length) return null;
      return <div key={group.title} className="space-y-1">
        <p className="px-3 text-xs font-semibold text-[var(--fg-muted)]">{group.title}</p>
        {items.map(item => {
          const Icon = item.icon;
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} aria-current={active ? "page" : undefined}
            className={`menu-link ${active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--fg-muted)]"}`}><Icon className="h-4 w-4 shrink-0" />{item.label}</Link>;
        })}
      </div>;
    })}
  </nav>;
  const utilities = <div className="space-y-3 border-t border-[var(--border)] pt-4">
    <div className="text-sm"><p className="font-semibold">{adminName}</p><p className="text-[var(--accent)]">{roleLabel}</p><p dir="ltr" className="break-all text-xs text-[var(--fg-muted)]">{adminEmail}</p></div>
    <Link href="/" target="_blank" className="menu-link"><ExternalLink size={17} />{isAdminRtl ? "معاينة المتجر" : "Preview Store"}</Link>
    <button type="button" className="menu-link text-[var(--danger)]" onClick={handleLogout}><LogOut size={17} />{isAdminRtl ? "تسجيل الخروج" : "Sign out"}</button>
  </div>;
  const language = <button type="button" className="ui-button ui-secondary" onClick={() => setAdminLocale(adminLocale === "ar" ? "en" : "ar")}
    aria-label={isAdminRtl ? "Switch Admin to English" : "تحويل لوحة التحكم للعربية"}><Globe size={16} />{isAdminRtl ? "EN" : "عربي"}</button>;
  return <div dir={isAdminRtl ? "rtl" : "ltr"} lang={adminLocale} className="admin-content min-h-screen bg-[var(--bg)] text-[var(--fg)] lg:flex">
    <aside className="no-print sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-6 overflow-y-auto border-e border-[var(--border)] bg-white p-4 lg:flex">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin" className="display-font text-xl font-semibold">{isAdminRtl ? "رَونق" : "Rawnaq"}</Link>{language}
      </div>
      <div className="flex-1">{navigation}</div>
      {utilities}
    </aside>
    <div className="min-w-0 flex-1">
      <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-white px-4 py-2 lg:hidden">
        <button type="button" className="ui-icon" onClick={() => setMenuOpen(true)} aria-label={isAdminRtl ? "فتح القائمة" : "Open menu"}><Menu size={21} /></button>
        <span className="display-font text-xl">{isAdminRtl ? "رَونق" : "Rawnaq"}</span>{language}
      </header>
      <main className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
    <OverlayDialog open={menuOpen} onClose={() => setMenuOpen(false)} side="start" title={isAdminRtl ? "لوحة التحكم" : "Admin navigation"} closeLabel={isAdminRtl ? "إغلاق" : "Close"}>
      <div className="space-y-6 p-4">{navigation}{utilities}</div>
    </OverlayDialog>
  </div>;
}
