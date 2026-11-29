import Link from "next/link";
import { Package, Store, Truck, CheckCircle2, XCircle, ArrowLeft, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getServerAdminLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const adminLocale = await getServerAdminLocale();
  const isRtl = adminLocale === "ar";
  const DirectionalArrow = isRtl ? ArrowLeft : ArrowRight;

  const [
    totalProducts,
    inStockProducts,
    outOfStockProducts,
    activeReservations,
    activeDeliveries,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { inStock: true } }),
    prisma.product.count({ where: { inStock: false } }),
    prisma.order.count({
      where: {
        orderType: "PICKUP",
        status: { in: ["NEW", "READY_FOR_PICKUP"] },
      },
    }),
    prisma.order.count({
      where: {
        orderType: "DELIVERY",
        status: { in: ["PREPARING", "OUT_FOR_DELIVERY"] },
      },
    }),
  ]);

  const stats = [
    {
      label: isRtl ? "إجمالي المنتجات" : "Total Products",
      value: totalProducts,
      icon: Package,
      href: "/admin/products",
      color: "text-[var(--accent)]",
    },
    {
      label: isRtl ? "منتجات متوفرة" : "In Stock",
      value: inStockProducts,
      icon: CheckCircle2,
      href: "/admin/products",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: isRtl ? "غير متوفر حالياً" : "Out of Stock",
      value: outOfStockProducts,
      icon: XCircle,
      href: "/admin/products",
      color: "text-rose-600 dark:text-rose-400",
    },
    {
      label: isRtl ? "حجوزات قيد المتابعة" : "Active Pickups",
      value: activeReservations,
      icon: Store,
      href: "/admin/reservations",
      color: "text-sky-600 dark:text-sky-400",
    },
    {
      label: isRtl ? "طلبات توصيل نشطة" : "Active Deliveries",
      value: activeDeliveries,
      icon: Truck,
      href: "/admin/delivery",
      color: "text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--fg)]">
          {isRtl ? "لوحة التحكم — نظرة عامة" : "Admin Dashboard — Overview"}
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          {isRtl
            ? "إدارة منتجات رَونق، متابعة حجوزات المحل، وطلبات التوصيل من مكان واحد."
            : "Manage Rawnaq products, in-store pickup reservations, and delivery orders in one place."}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 hover:border-[var(--accent)] transition space-y-3"
            >
              <div className="flex items-center justify-between">
                <Icon className={`w-5 h-5 ${stat.color}`} />
                <DirectionalArrow className="w-4 h-4 text-[var(--fg-muted)]" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-[var(--fg)]">{stat.value}</div>
                <div className="text-xs text-[var(--fg-muted)] mt-0.5">{stat.label}</div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/products"
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 hover:border-[var(--accent)] transition space-y-2"
        >
          <h2 className="text-base font-bold text-[var(--fg)]">
            {isRtl ? "إدارة الكتالوج والمنتجات" : "Catalog & Product Management"}
          </h2>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            {isRtl
              ? "إضافة منتجات جديدة، تعديل الأسعار والمقاسات والألوان، تبديل حالة التوافر بنقرة واحدة، أو حذف المنتجات نهائياً مع صورها."
              : "Add new products, edit prices, sizes & colors, toggle availability in one click, or permanently delete items with their images."}
          </p>
        </Link>

        <Link
          href="/admin/reservations"
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 hover:border-[var(--accent)] transition space-y-2"
        >
          <h2 className="text-base font-bold text-[var(--fg)]">
            {isRtl ? "متابعة الحجوزات في المحل" : "In-Store Pickup Reservations"}
          </h2>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            {isRtl
              ? "استعراض طلبات الاستلام من الفرع، بيانات العملاء، الأصناف المحجوزة، وتحديث حالة التجهيز والاستلام."
              : "Review in-store pickup orders, customer details, reserved items, and update preparation & pickup statuses."}
          </p>
        </Link>

        <Link
          href="/admin/delivery"
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 hover:border-[var(--accent)] transition space-y-2"
        >
          <h2 className="text-base font-bold text-[var(--fg)]">
            {isRtl ? "متابعة طلبات التوصيل" : "Delivery Orders Management"}
          </h2>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            {isRtl
              ? "عرض الطلبات المؤكدة داخل النطاق الجغرافي المسموح، العناوين التفصيلية، وتحديث مراحل التوصيل."
              : "View confirmed orders within allowed delivery zones, detailed addresses, and update delivery stages."}
          </p>
        </Link>
      </div>
    </div>
  );
}
