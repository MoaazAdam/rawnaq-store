import Link from "next/link";
import { AlertTriangle, Package, ShoppingCart, RotateCcw, DollarSign, MessageSquare } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdminPageSession } from "@/lib/security/auth";
import { getServerAdminLocale } from "@/lib/i18n-server";
import { formatCurrency } from "@/lib/i18n";
import { AdminAnalyticsCharts } from "@/components/admin/AdminAnalyticsCharts";
import { AdminPageHeading } from "@/components/admin/AdminPageHeading";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const session = await requireAdminPageSession();
  const locale = await getServerAdminLocale();
  const isAr = locale === "ar";
  const showRevenue = session.role === "SUPER_ADMIN";

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalProducts,
    outOfStockCount,
    orders,
    lowStockVariants,
    pendingReturns,
    newMessages,
    topItems,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { inStock: false } }),
    prisma.order.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: {
        createdAt: true,
        totalAmount: true,
        status: true,
        orderType: true,
        paymentMethod: true,
      },
    }),
    prisma.productVariant.findMany({
      where: { stockQuantity: { lte: 3 } },
      include: { product: { select: { title: true, slug: true } } },
      orderBy: { stockQuantity: "asc" },
      take: 6,
    }),
    prisma.returnRequest.count({ where: { status: "PENDING" } }),
    prisma.contactMessage.count({ where: { status: "NEW" } }),
    prisma.orderItem.groupBy({
      by: ["productTitleSnapshot"],
      where: { order: { status: { not: "CANCELLED" } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);

  const activeOrders = orders.filter((o) => o.status !== "CANCELLED");
  const totalRevenue = activeOrders.reduce((s, o) => s + o.totalAmount, 0);

  // Build daily revenue series for last 14 buckets
  const bucketMap = new Map<string, { label: string; revenue: number; orders: number }>();
  for (let i = 9; i >= 0; i--) {
    const d = new Date(Date.now() - i * 3 * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(5, 10);
    bucketMap.set(key, { label: key, revenue: 0, orders: 0 });
  }
  const keys = Array.from(bucketMap.keys());
  for (const o of activeOrders) {
    const dayKey = o.createdAt.toISOString().slice(5, 10);
    const targetKey = bucketMap.has(dayKey) ? dayKey : keys[keys.length - 1];
    const entry = bucketMap.get(targetKey);
    if (entry) {
      entry.revenue += o.totalAmount;
      entry.orders += 1;
    }
  }

  const pickupCount = activeOrders.filter((o) => o.orderType === "PICKUP").length;
  const deliveryCount = activeOrders.filter((o) => o.orderType === "DELIVERY").length;
  const codCount = activeOrders.filter((o) => o.paymentMethod === "COD").length;
  const cardCount = activeOrders.filter((o) => o.paymentMethod === "PAYMOB_CARD").length;
  const appleCount = activeOrders.filter((o) => o.paymentMethod === "APPLE_PAY").length;

  return (
    <div className="space-y-8">
      <AdminPageHeading title={isAr ? "نظرة عامة والإحصائيات" : "Overview & Analytics"}
        description={isAr ? `مرحباً، ${session.name}` : `Welcome back, ${session.name}`} />

      {/* KPI Cards */}
      <div className={`grid grid-cols-2 gap-4 ${showRevenue ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
        {showRevenue && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
              <span>{isAr ? "إيرادات 30 يوماً" : "30d Revenue"}</span>
              <DollarSign className="w-4 h-4 text-[var(--accent)]" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-[var(--fg)]">
              {formatCurrency(totalRevenue, locale)}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
            <span>{isAr ? "الطلبات النشطة" : "Active Orders"}</span>
            <ShoppingCart className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <div className="text-2xl font-extrabold text-[var(--fg)]">{activeOrders.length}</div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
            <span>{isAr ? "المنتجات" : "Products"}</span>
            <Package className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <div className="text-2xl font-extrabold text-[var(--fg)]">
            {totalProducts}{" "}
            <span className="text-xs font-semibold text-rose-500">
              ({outOfStockCount} {isAr ? "نافد" : "OOS"})
            </span>
          </div>
        </div>

        <div className="ui-panel p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
            <span>{isAr ? "مرتجعات قيد المراجعة" : "Pending returns"}</span>
            <RotateCcw className="w-4 h-4 text-[var(--accent)]" />
          </div>
          {session.role === "INVENTORY_MANAGER"
            ? <span className="text-2xl font-semibold">{pendingReturns}</span>
            : <Link href="/admin/returns" className="text-2xl font-semibold text-[var(--fg)] hover:text-[var(--accent)]">{pendingReturns}</Link>}
        </div>
        <div className="ui-panel p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
            <span>{isAr ? "رسائل جديدة" : "New messages"}</span>
            <MessageSquare className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <div className="text-2xl font-semibold text-[var(--fg)]">{newMessages}</div>
        </div>
      </div>

      {/* Charts */}
      <AdminAnalyticsCharts
        showRevenue={showRevenue}
        revenueSeries={Array.from(bucketMap.values())}
        fulfillmentSplit={[
          { name: isAr ? "استلام من الفرع" : "Pickup", value: pickupCount },
          { name: isAr ? "توصيل" : "Delivery", value: deliveryCount },
        ]}
        paymentSplit={[
          { name: "COD", value: codCount },
          { name: "Paymob Card", value: cardCount },
          { name: "Apple Pay", value: appleCount },
        ]}
        topProducts={topItems.map((it) => ({
          title: it.productTitleSnapshot.slice(0, 22),
          sold: it._sum.quantity ?? 0,
        }))}
      />

      {/* Low Stock Alerts */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg)]">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>{isAr ? "تنبيهات انخفاض المخزون" : "Low-Stock Alerts"}</span>
          </h2>
          <Link
            href="/admin/products"
            className="text-xs font-bold text-[var(--accent)] hover:underline"
          >
            {isAr ? "إدارة المخزون" : "Manage Inventory"}
          </Link>
        </div>

        {lowStockVariants.length === 0 ? (
          <p className="text-sm text-[var(--fg-muted)]">
            {isAr ? "جميع المتغيرات بمخزون ممتاز." : "All variants are well-stocked."}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {lowStockVariants.map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[var(--fg)] truncate">{v.product.title}</p>
                  <p className="text-[var(--fg-muted)]">
                    {[v.size, v.color].filter(Boolean).join(" • ") || "Default"}
                  </p>
                </div>
                <span className="rounded-full bg-amber-500/20 px-2.5 py-1 font-extrabold text-amber-800 dark:text-amber-200 shrink-0">
                  {v.stockQuantity} {isAr ? "متبقي" : "left"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
