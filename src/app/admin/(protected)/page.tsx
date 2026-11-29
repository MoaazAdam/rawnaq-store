import Link from "next/link";
import { Package, Store, Truck, CheckCircle2, XCircle, ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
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
      label: "إجمالي المنتجات",
      value: totalProducts,
      icon: Package,
      href: "/admin/products",
      color: "text-[var(--accent)]",
    },
    {
      label: "منتجات متوفرة",
      value: inStockProducts,
      icon: CheckCircle2,
      href: "/admin/products",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "غير متوفر حالياً",
      value: outOfStockProducts,
      icon: XCircle,
      href: "/admin/products",
      color: "text-rose-600 dark:text-rose-400",
    },
    {
      label: "حجوزات قيد المتابعة",
      value: activeReservations,
      icon: Store,
      href: "/admin/reservations",
      color: "text-sky-600 dark:text-sky-400",
    },
    {
      label: "طلبات توصيل نشطة",
      value: activeDeliveries,
      icon: Truck,
      href: "/admin/delivery",
      color: "text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--fg)]">لوحة التحكم — نظرة عامة</h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          إدارة منتجات تساهيل، متابعة حجوزات المحل، وطلبات التوصيل من مكان واحد.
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
                <ArrowLeft className="w-4 h-4 text-[var(--fg-muted)]" />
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
          <h2 className="text-base font-bold text-[var(--fg)]">إدارة الكتالوج والمنتجات</h2>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            إضافة منتجات جديدة، تعديل الأسعار والمقاسات والألوان، تبديل حالة التوافر بنقرة واحدة، أو حذف المنتجات التجريبية نهائياً مع صورها.
          </p>
        </Link>

        <Link
          href="/admin/reservations"
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 hover:border-[var(--accent)] transition space-y-2"
        >
          <h2 className="text-base font-bold text-[var(--fg)]">متابعة الحجوزات في المحل</h2>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            استعراض طلبات الاستلام من الفرع، بيانات العملاء، الأصناف المحجوزة، وتحديث حالة التجهيز والاستلام.
          </p>
        </Link>

        <Link
          href="/admin/delivery"
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 hover:border-[var(--accent)] transition space-y-2"
        >
          <h2 className="text-base font-bold text-[var(--fg)]">متابعة طلبات التوصيل</h2>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            عرض الطلبات المؤكدة داخل النطاق الجغرافي المسموح، العناوين التفصيلية، وتحديث مراحل التوصيل.
          </p>
        </Link>
      </div>
    </div>
  );
}
