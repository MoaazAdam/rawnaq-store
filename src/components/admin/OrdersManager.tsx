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
  History,
  Ruler,
  Palette,
  Hash,
} from "lucide-react";
import {
  ALL_ORDER_STATUS_MAP,
  DELIVERY_STATUSES,
  PICKUP_STATUSES,
} from "@/lib/constants";
import { getCurrencyLabel, ORDER_STATUS_LABELS, translateArea, translateColor } from "@/lib/i18n";
import { useAdminLocale, useCart, useToast } from "@/components/providers/AppProviders";

export interface OrderEditHistoryEntry {
  editedAt: string;
  productTitle: string;
  from: { size: string; color: string; quantity: number };
  to: { size: string; color: string; quantity: number };
}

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
  editHistoryJson?: string;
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
          <Search
            className={`w-4 h-4 text-[var(--fg-muted)] absolute top-1/2 -translate-y-1/2 ${
              isAdminRtl ? "right-3.5" : "left-3.5"
            }`}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAdminRtl
                ? "بحث برقم الطلب أو الاسم أو الهاتف..."
                : "Search by order code, name, or phone..."
            }
            className={`w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] py-2 text-sm text-[var(--fg)] ${
              isAdminRtl ? "pr-10 pl-4" : "pl-10 pr-4"
            }`}
          />
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] py-14 text-center text-sm text-[var(--fg-muted)]">
          {isAdminRtl ? "لا توجد طلبات في هذا التصنيف حالياً." : "No orders in this category yet."}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const statusMeta = ALL_ORDER_STATUS_MAP[order.status] || {
              label: order.status,
              badgeClass: "",
            };
            const statusLabel = ORDER_STATUS_LABELS[order.status]?.[adminLocale] || statusMeta.label;
            const waNumber = order.customerPhone.startsWith("01")
              ? `2${order.customerPhone}`
              : order.customerPhone;

            let editHistory: OrderEditHistoryEntry[] = [];
            try {
              const parsed = JSON.parse(order.editHistoryJson || "[]");
              if (Array.isArray(parsed)) editHistory = parsed;
            } catch {
              editHistory = [];
            }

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
                        {statusLabel}
                      </span>
                      {editHistory.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          <History className="w-3 h-3" />
                          <span>{isAdminRtl ? "تم التعديل" : "Edited"}</span>
                        </span>
                      )}
                      {mode === "CANCELLED" && (
                        <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--fg)]">
                          {order.orderType === "PICKUP"
                            ? isAdminRtl ? "حجز في المحل" : "In-Store Pickup"
                            : isAdminRtl ? "طلب توصيل" : "Delivery"}
                        </span>
                      )}
                      <span className="text-xs text-[var(--fg-muted)]">
                        {new Date(order.createdAt).toLocaleString(isAdminRtl ? "ar-EG" : "en-US")}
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
                        <span>{isAdminRtl ? "واتساب" : "WhatsApp"}</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {mode !== "CANCELLED" ? (
                      <>
                        <label className="text-xs font-semibold text-[var(--fg-muted)]">
                          {isAdminRtl ? "تحديث الحالة:" : "Status:"}
                        </label>
                        <select
                          disabled={busyId === order.id}
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
                        >
                          {statuses.map((s) => (
                            <option key={s.key} value={s.key}>
                              {ORDER_STATUS_LABELS[s.key]?.[adminLocale] || s.label}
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
                          <span>{isAdminRtl ? "إلغاء الطلب" : "Cancel Order"}</span>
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
                        <span>{isAdminRtl ? "حذف نهائي" : "Delete Forever"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {order.orderType === "DELIVERY" && order.deliveryArea && (
                  <div className="flex items-start gap-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-xs">
                    <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[var(--fg)]">
                        {translateArea(order.deliveryArea, adminLocale)}
                      </strong>
                      <span className="mx-1.5">—</span>
                      <span className="text-[var(--fg-muted)]">{order.deliveryAddress}</span>
                    </div>
                  </div>
                )}

                {order.notes && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    {isAdminRtl ? "ملاحظة العميل:" : "Customer Note:"} {order.notes}
                  </div>
                )}

                {/* Order Items with 3 Separate Visual Cards (Size, Color, Qty) */}
                <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="space-y-2">
                        <div className="font-bold text-sm text-[var(--fg)]">
                          {item.productTitleSnapshot}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {item.selectedSize && (
                            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 shadow-2xs">
                              <Ruler className="w-3.5 h-3.5 text-[var(--accent)]" />
                              <span className="text-[11px] text-[var(--fg-muted)]">
                                {isAdminRtl ? "المقاس:" : "Size:"}
                              </span>
                              <span className="font-bold text-[var(--fg)]">{item.selectedSize}</span>
                            </div>
                          )}
                          {item.selectedColor && (
                            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 shadow-2xs">
                              <Palette className="w-3.5 h-3.5 text-[var(--accent)]" />
                              <span className="text-[11px] text-[var(--fg-muted)]">
                                {isAdminRtl ? "اللون:" : "Color:"}
                              </span>
                              <span className="font-bold text-[var(--fg)]">
                                {translateColor(item.selectedColor, adminLocale)}
                              </span>
                            </div>
                          )}
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 shadow-2xs">
                            <Hash className="w-3.5 h-3.5 text-[var(--accent)]" />
                            <span className="text-[11px] text-[var(--fg-muted)]">
                              {isAdminRtl ? "الكمية:" : "Qty:"}
                            </span>
                            <span className="font-bold text-[var(--fg)] tabular-nums">
                              {item.quantity}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="font-extrabold text-sm text-[var(--fg)] shrink-0">
                        {(item.unitPriceSnapshot * item.quantity).toLocaleString(
                          isAdminRtl ? "ar-EG" : "en-US"
                        )}{" "}
                        {getCurrencyLabel(adminLocale, storeConfig.currencyLabel)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Customer Edit History */}
                {editHistory.length > 0 && (
                  <div className="rounded-xl border border-indigo-500/25 bg-[var(--bg)] p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      <History className="w-3.5 h-3.5" />
                      <span>
                        {isAdminRtl ? "سجل تعديلات العميل" : "Customer Edit History"} ({editHistory.length})
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {editHistory.map((entry, idx) => (
                        <div
                          key={`${entry.editedAt}-${idx}`}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border)] px-3 py-2 text-[11px]"
                        >
                          <div className="space-y-0.5">
                            <span className="font-bold text-[var(--fg)]">{entry.productTitle}: </span>
                            <span className="text-[var(--fg-muted)]">
                              {entry.from.size && `${entry.from.size} / `}
                              {entry.from.color} × {entry.from.quantity}
                            </span>
                            <span className="mx-1.5 font-bold text-[var(--accent)]">→</span>
                            <span className="font-semibold text-[var(--fg)]">
                              {entry.to.size && `${entry.to.size} / `}
                              {entry.to.color} × {entry.to.quantity}
                            </span>
                          </div>
                          <span className="text-[var(--fg-muted)] shrink-0" dir="ltr">
                            {new Date(entry.editedAt).toLocaleString(isAdminRtl ? "ar-EG" : "en-US")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-4 text-xs">
                  <span className="text-[var(--fg-muted)]">
                    {isAdminRtl ? "المنتجات:" : "Subtotal:"}{" "}
                    {order.subtotalAmount.toLocaleString(isAdminRtl ? "ar-EG" : "en-US")}{" "}
                    {getCurrencyLabel(adminLocale, storeConfig.currencyLabel)}
                  </span>
                  {order.deliveryFee > 0 && (
                    <span className="text-[var(--fg-muted)]">
                      {isAdminRtl ? "التوصيل:" : "Delivery:"}{" "}
                      {order.deliveryFee.toLocaleString(isAdminRtl ? "ar-EG" : "en-US")}{" "}
                      {getCurrencyLabel(adminLocale, storeConfig.currencyLabel)}
                    </span>
                  )}
                  <span className="text-sm font-extrabold text-[var(--fg)]">
                    {isAdminRtl ? "الإجمالي:" : "Total:"}{" "}
                    {order.totalAmount.toLocaleString(isAdminRtl ? "ar-EG" : "en-US")}{" "}
                    {getCurrencyLabel(adminLocale, storeConfig.currencyLabel)}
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
              <h3 className="text-lg font-extrabold">
                {isAdminRtl ? "تأكيد إلغاء الطلب" : "Confirm Order Cancellation"}
              </h3>
            </div>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
              {isAdminRtl ? (
                <>
                  هل أنت متأكد من إلغاء الطلب{" "}
                  <strong className="font-mono text-[var(--fg)]" dir="ltr">
                    {confirmCancel.referenceCode}
                  </strong>
                  ؟ سيتم نقله إلى قسم <strong>الطلبات الملغية</strong> ولا يمكن التراجع عن ذلك.
                </>
              ) : (
                <>
                  Are you sure you want to cancel order{" "}
                  <strong className="font-mono text-[var(--fg)]" dir="ltr">
                    {confirmCancel.referenceCode}
                  </strong>
                  ? It will be moved to <strong>Cancelled Orders</strong> and cannot be restored.
                </>
              )}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCancel(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold"
              >
                {isAdminRtl ? "تراجع" : "Back"}
              </button>
              <button
                type="button"
                disabled={busyId === confirmCancel.id}
                onClick={handleCancelOrder}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busyId === confirmCancel.id && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isAdminRtl ? "تأكيد الإلغاء" : "Confirm Cancel"}</span>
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
              <h3 className="text-lg font-extrabold">
                {isAdminRtl ? "تأكيد الحذف النهائي" : "Confirm Permanent Delete"}
              </h3>
            </div>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
              {isAdminRtl ? (
                <>
                  هل أنت متأكد من حذف الطلب الملغي{" "}
                  <strong className="font-mono text-[var(--fg)]" dir="ltr">
                    {confirmDelete.referenceCode}
                  </strong>{" "}
                  نهائياً من قاعدة البيانات؟
                </>
              ) : (
                <>
                  Are you sure you want to permanently delete cancelled order{" "}
                  <strong className="font-mono text-[var(--fg)]" dir="ltr">
                    {confirmDelete.referenceCode}
                  </strong>{" "}
                  from the database?
                </>
              )}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold"
              >
                {isAdminRtl ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={busyId === confirmDelete.id}
                onClick={handleDeleteOrder}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busyId === confirmDelete.id && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isAdminRtl ? "حذف نهائي" : "Delete Forever"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
