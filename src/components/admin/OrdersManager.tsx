"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Phone,
  MapPin,
  MessageCircle,
  Store,
  Truck,
  Trash2,
  Ban,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import {
  ALL_ORDER_STATUS_MAP,
  DELIVERY_STATUSES,
  PICKUP_STATUSES,
} from "@/lib/constants";
import { ORDER_STATUS_LABELS } from "@/lib/i18n";
import { useAdminLocale, useCart, useToast } from "@/components/providers/AppProviders";

export interface AdminOrderRow {
  id: string;
  referenceCode: string;
  orderType: string;
  customerName: string;
  customerPhone: string;
  deliveryArea: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  subtotalAmount: number;
  deliveryFee: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: Array<{
    id: string;
    productTitleSnapshot: string;
    unitPriceSnapshot: number;
    selectedSize: string;
    selectedColor: string;
    quantity: number;
  }>;
}

export function OrdersManager({
  mode,
  initialOrders,
}: {
  mode: "PICKUP" | "DELIVERY" | "CANCELLED";
  initialOrders: AdminOrderRow[];
}) {
  const { storeConfig } = useCart();
  const { adminLocale, isAdminRtl } = useAdminLocale();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<AdminOrderRow | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminOrderRow | null>(null);

  // Exclude CANCELLED from active status dropdowns & tabs
  const statuses =
    mode === "PICKUP"
      ? PICKUP_STATUSES.filter((s) => s.key !== "CANCELLED")
      : mode === "DELIVERY"
      ? DELIVERY_STATUSES.filter((s) => s.key !== "CANCELLED")
      : [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (mode === "CANCELLED") {
        if (statusFilter === "PICKUP" && order.orderType !== "PICKUP") return false;
        if (statusFilter === "DELIVERY" && order.orderType !== "DELIVERY") return false;
      } else if (statusFilter !== "ALL" && order.status !== statusFilter) {
        return false;
      }

      if (q) {
        const hay = `${order.referenceCode} ${order.customerName} ${order.customerPhone} ${
          order.deliveryArea || ""
        } ${order.deliveryAddress || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, search, mode]);

  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذر تحديث حالة الطلب", "error");
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: data.order.status } : o))
      );
      showToast("تم تحديث حالة الطلب بنجاح", "success");
    } catch {
      showToast("حدث خطأ أثناء التحديث", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOrder = async () => {
    if (!confirmCancel) return;
    setBusyId(confirmCancel.id);
    try {
      const res = await fetch(`/api/admin/orders/${confirmCancel.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذر إلغاء الطلب", "error");
        return;
      }
      // Remove from active queue; now lives under الطلبات الملغية
      setOrders((prev) => prev.filter((o) => o.id !== confirmCancel.id));
      showToast("تم إلغاء الطلب ونقله إلى الطلبات الملغية", "success");
      setConfirmCancel(null);
    } catch {
      showToast("حدث خطأ أثناء إلغاء الطلب", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOrder = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    try {
      const res = await fetch(`/api/admin/orders/${confirmDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذر حذف الطلب", "error");
        return;
      }
      setOrders((prev) => prev.filter((o) => o.id !== confirmDelete.id));
      showToast("تم حذف الطلب نهائياً من النظام", "success");
      setConfirmDelete(null);
    } catch {
      showToast("حدث خطأ أثناء حذف الطلب", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
            mode === "CANCELLED"
              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
              : "bg-[var(--accent-soft)] text-[var(--accent)]"
          }`}
        >
          {mode === "PICKUP" ? (
            <Store className="w-5 h-5" />
          ) : mode === "DELIVERY" ? (
            <Truck className="w-5 h-5" />
          ) : (
            <Ban className="w-5 h-5" />
          )}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--fg)]">
            {mode === "PICKUP"
              ? isAdminRtl ? "متابعة الحجوزات في المحل" : "In-Store Pickup Reservations"
              : mode === "DELIVERY"
              ? isAdminRtl ? "متابعة طلبات التوصيل" : "Delivery Orders"
              : isAdminRtl ? "الطلبات الملغية" : "Cancelled Orders"}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            {mode === "PICKUP"
              ? isAdminRtl
                ? "إدارة طلبات الاستلام من الفرع وتجهيز القطع للعملاء."
                : "Manage in-store pickup orders and prepare items for customers."
              : mode === "DELIVERY"
              ? isAdminRtl
                ? "إدارة طلبات التوصيل المؤكدة داخل النطاق الجغرافي المسموح."
                : "Manage confirmed delivery orders within allowed delivery zones."
              : isAdminRtl
                ? "سجل الطلبات الملغية (لا يمكن التراجع عن الإلغاء، ويمكن حذفها نهائياً فقط)."
                : "Cancelled orders log (cannot be restored, permanent delete only)."}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              statusFilter === "ALL"
                ? "bg-[var(--fg)] text-[var(--bg)]"
                : "bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--fg-muted)]"
            }`}
          >
            {isAdminRtl ? "الكل" : "All"} ({orders.length})
          </button>

          {mode === "CANCELLED" ? (
            <>
              <button
                type="button"
                onClick={() => setStatusFilter("PICKUP")}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  statusFilter === "PICKUP"
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--fg-muted)]"
                }`}
              >
                {isAdminRtl ? "حجز في المحل" : "Pickup"} (
                {orders.filter((o) => o.orderType === "PICKUP").length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("DELIVERY")}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  statusFilter === "DELIVERY"
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--fg-muted)]"
                }`}
              >
                {isAdminRtl ? "طلب توصيل" : "Delivery"} (
                {orders.filter((o) => o.orderType === "DELIVERY").length})
              </button>
            </>
          ) : (
            statuses.map((st) => {
              const count = orders.filter((o) => o.status === st.key).length;
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setStatusFilter(st.key)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    statusFilter === st.key
                      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--fg-muted)]"
                  }`}
                >
                  {ORDER_STATUS_LABELS[st.key]?.[adminLocale] || st.label} ({count})
                </button>
              );
            })
          )}
        </div>

        <div className="relative md:w-72">
          <Search className="w-4 h-4 text-[var(--fg-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الطلب أو الاسم أو الهاتف..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pr-10 pl-4 py-2 text-sm text-[var(--fg)]"
          />
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] py-14 text-center text-sm text-[var(--fg-muted)]">
          لا توجد طلبات في هذا التصنيف حالياً.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const statusMeta = ALL_ORDER_STATUS_MAP[order.status] || {
              label: order.status,
              badgeClass: "",
            };
            const waNumber = order.customerPhone.startsWith("01")
              ? `2${order.customerPhone}`
              : order.customerPhone;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className="font-mono text-base font-extrabold text-[var(--fg)]"
                        dir="ltr"
                      >
                        {order.referenceCode}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                      {mode === "CANCELLED" && (
                        <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--fg)]">
                          {order.orderType === "PICKUP" ? "حجز في المحل" : "طلب توصيل"}
                        </span>
                      )}
                      <span className="text-xs text-[var(--fg-muted)]">
                        {new Date(order.createdAt).toLocaleString("ar-EG")}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <span className="font-bold text-[var(--fg)]">{order.customerName}</span>
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                        dir="ltr"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{order.customerPhone}</span>
                      </a>
                      <a
                        href={`https://wa.me/${waNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>واتساب</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {mode !== "CANCELLED" ? (
                      <>
                        <label className="text-xs font-semibold text-[var(--fg-muted)]">
                          تحديث الحالة:
                        </label>
                        <select
                          disabled={busyId === order.id}
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
                        >
                          {statuses.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => setConfirmCancel(order)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>إلغاء الطلب</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => setConfirmDelete(order)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف نهائي</span>
                      </button>
                    )}
                  </div>
                </div>

                {order.orderType === "DELIVERY" && order.deliveryArea && (
                  <div className="flex items-start gap-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-xs">
                    <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[var(--fg)]">{order.deliveryArea}</strong>
                      <span className="mx-1.5">—</span>
                      <span className="text-[var(--fg-muted)]">{order.deliveryAddress}</span>
                    </div>
                  </div>
                )}

                {order.notes && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    ملاحظة العميل: {order.notes}
                  </div>
                )}

                <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[var(--fg)]">
                          {item.productTitleSnapshot}
                        </span>
                        <span className="text-[var(--fg-muted)] mr-2">
                          ({item.selectedSize ? `المقاس: ${item.selectedSize} • ` : ""}
                          اللون: {item.selectedColor} • الكمية: {item.quantity})
                        </span>
                      </div>
                      <span className="font-bold text-[var(--fg)]">
                        {(item.unitPriceSnapshot * item.quantity).toLocaleString("ar-EG")}{" "}
                        {storeConfig.currencyLabel}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-4 text-xs">
                  <span className="text-[var(--fg-muted)]">
                    المنتجات: {order.subtotalAmount.toLocaleString("ar-EG")}{" "}
                    {storeConfig.currencyLabel}
                  </span>
                  {order.deliveryFee > 0 && (
                    <span className="text-[var(--fg-muted)]">
                      التوصيل: {order.deliveryFee.toLocaleString("ar-EG")}{" "}
                      {storeConfig.currencyLabel}
                    </span>
                  )}
                  <span className="text-sm font-extrabold text-[var(--fg)]">
                    الإجمالي: {order.totalAmount.toLocaleString("ar-EG")}{" "}
                    {storeConfig.currencyLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Order Confirmation Modal */}
      {confirmCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-extrabold">تأكيد إلغاء الطلب</h3>
            </div>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
              هل أنت متأكد من إلغاء الطلب{" "}
              <strong className="font-mono text-[var(--fg)]" dir="ltr">
                {confirmCancel.referenceCode}
              </strong>
              ؟ سيتم نقله إلى قسم <strong>الطلبات الملغية</strong> ولا يمكن التراجع عن ذلك.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCancel(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold"
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={busyId === confirmCancel.id}
                onClick={handleCancelOrder}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busyId === confirmCancel.id && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>تأكيد الإلغاء</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hard Delete Cancelled Order Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-extrabold">تأكيد الحذف النهائي</h3>
            </div>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
              هل أنت متأكد من حذف الطلب الملغي{" "}
              <strong className="font-mono text-[var(--fg)]" dir="ltr">
                {confirmDelete.referenceCode}
              </strong>{" "}
              نهائياً من قاعدة البيانات؟
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={busyId === confirmDelete.id}
                onClick={handleDeleteOrder}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busyId === confirmDelete.id && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>حذف نهائي</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
