"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  PackageSearch,
  Loader2,
  Pencil,
  XCircle,
  Check,
  X,
  Minus,
  Plus,
  CheckCircle2,
  ShoppingBag,
} from "lucide-react";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { GoogleLogo } from "@/components/layout/GoogleOneTapCorner";
import { ALL_ORDER_STATUS_MAP } from "@/lib/constants";
import {
  useCart,
  useCustomerAuth,
  useLocale,
  useToast,
} from "@/components/providers/AppProviders";
import {
  formatCurrency,
  ORDER_STATUS_LABELS,
  translateArea,
  translateColor,
} from "@/lib/i18n";
import type { CustomerOrderDTO } from "@/lib/orders";

interface ItemDraft {
  itemId: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

function MyOrdersContent() {
  const searchParams = useSearchParams();
  const justPlaced = searchParams.get("placed") === "1";

  const { storeConfig } = useCart();
  const { customer, authLoading, signInWithGoogle } = useCustomerAuth();
  const { locale, isRtl, t } = useLocale();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<CustomerOrderDTO[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchMyOrders = useCallback(async () => {
    if (!customer) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const res = await fetch("/api/orders/my", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingOrders(false);
    }
  }, [customer]);

  useEffect(() => {
    void fetchMyOrders();
  }, [fetchMyOrders]);

  const startEditing = (order: CustomerOrderDTO) => {
    const nextDrafts: Record<string, ItemDraft> = {};
    for (const item of order.items) {
      nextDrafts[item.id] = {
        itemId: item.id,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        quantity: item.quantity,
      };
    }
    setDrafts(nextDrafts);
    setEditingOrderId(order.id);
    setConfirmCancelId(null);
  };

  const handleSaveEdit = async (order: CustomerOrderDTO) => {
    setBusyId(order.id);
    try {
      const editableItems = order.items
        .filter((i) => i.canEditItem && drafts[i.id])
        .map((i) => drafts[i.id]);

      const res = await fetch("/api/orders/my", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_ITEMS",
          orderId: order.id,
          items: editableItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || (isRtl ? "تعذر تعديل الطلب" : "Could not update order"), "error");
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order : o)));
      setEditingOrderId(null);
      showToast(isRtl ? "تم تعديل الطلب بنجاح" : "Order updated successfully", "success");
    } catch {
      showToast(isRtl ? "حدث خطأ أثناء حفظ التعديلات" : "Error saving changes", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOrder = async (order: CustomerOrderDTO) => {
    setBusyId(order.id);
    try {
      const res = await fetch("/api/orders/my", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CANCEL",
          orderId: order.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || (isRtl ? "تعذر إلغاء الطلب" : "Could not cancel order"), "error");
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order : o)));
      setConfirmCancelId(null);
      setEditingOrderId(null);
      showToast(isRtl ? "تم إلغاء الطلب" : "Order cancelled", "success");
    } catch {
      showToast(isRtl ? "حدث خطأ أثناء إلغاء الطلب" : "Error cancelling order", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="flex-1 mx-auto w-full max-w-2xl px-4 sm:px-6 py-12 space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <PackageSearch className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--fg)]">
          {isRtl ? "طلباتي" : "My Orders"}
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          {isRtl
            ? "جميع طلباتك مرتبطة بحسابك في جوجل لمتابعتها وتعديلها بسهولة في أي وقت."
            : "All your orders are linked directly to your Google account for easy tracking and editing."}
        </p>
      </div>

      {justPlaced && !bannerDismissed && !loadingOrders && orders.length > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-600/30 bg-[var(--bg-elevated)] p-4 text-sm font-semibold text-[var(--fg)] shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <span>
              {isRtl
                ? "تم استلام طلبك بنجاح وحفظه في حسابك!"
                : "Your order has been placed and saved to your account!"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label={isRtl ? "إغلاق" : "Dismiss"}
            className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {authLoading ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center text-xs text-[var(--fg-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{isRtl ? "جاري التحقق من الحساب..." : "Checking account..."}</span>
        </div>
      ) : !customer ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-white">
            <GoogleLogo className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[var(--fg)]">
            {isRtl ? "سجّل الدخول بحساب جوجل لعرض طلباتك" : "Sign in with Google to view your orders"}
          </h2>
          <p className="text-sm text-[var(--fg-muted)] max-w-md mx-auto">
            {isRtl
              ? "بمجرد تسجيل الدخول، ستظهر هنا كل طلباتك السابقة والحالية ويمكنك تعديلها أو إلغاؤها بضغطة زر."
              : "Once signed in, all your past and active orders will appear here automatically."}
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={async () => {
              setSigningIn(true);
              try {
                await signInWithGoogle("/orders");
              } finally {
                setSigningIn(false);
              }
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-6 py-3 text-sm font-bold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition shadow-sm"
          >
            <GoogleLogo className="w-4 h-4" />
            <span>
              {signingIn
                ? isRtl ? "جاري الدخول..." : "Signing in..."
                : isRtl ? "المتابعة بحساب Google" : "Continue with Google"}
            </span>
          </button>
        </div>
      ) : loadingOrders ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center text-xs text-[var(--fg-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{isRtl ? "جاري تحميل طلباتك..." : "Loading your orders..."}</span>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] py-14 px-6 text-center space-y-3">
          <ShoppingBag className="w-10 h-10 mx-auto text-[var(--fg-muted)]" />
          <p className="text-base font-bold text-[var(--fg)]">
            {isRtl ? "لا توجد طلبات مسجلة في حسابك بعد" : "No orders in your account yet"}
          </p>
          <Link
            href="/"
            className="inline-flex rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--accent-fg)]"
          >
            {t.browseProducts}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order, index) => {
            const statusMeta = ALL_ORDER_STATUS_MAP[order.status] || {
              label: order.status,
              badgeClass: "",
            };
            const statusLabel = ORDER_STATUS_LABELS[order.status]?.[locale] || statusMeta.label;
            const isEditing = editingOrderId === order.id;
            const isBusy = busyId === order.id;

            return (
              <div
                key={order.id}
                className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
                  <div>
                    <div className="text-sm font-extrabold text-[var(--fg)]">
                      {isRtl ? `طلب #${orders.length - index}` : `Order #${orders.length - index}`}
                    </div>
                    <div className="text-[11px] text-[var(--fg-muted)]">
                      {new Date(order.createdAt).toLocaleString(isRtl ? "ar-EG" : "en-US")}
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
                  >
                    {statusLabel}
                  </span>
                </div>

                <div className="text-sm text-[var(--fg-muted)] space-y-1">
                  <div>
                    {isRtl ? "النوع:" : "Type:"}{" "}
                    <strong className="text-[var(--fg)]">
                      {order.orderType === "PICKUP"
                        ? isRtl ? "حجز في المحل" : "In-Store Pickup"
                        : isRtl ? "طلب توصيل" : "Home Delivery"}
                    </strong>
                  </div>
                  {order.deliveryArea && (
                    <div>
                      {isRtl ? "العنوان:" : "Address:"}{" "}
                      <strong className="text-[var(--fg)]">
                        {translateArea(order.deliveryArea, locale)}
                        {order.deliveryAddress ? ` — ${order.deliveryAddress}` : ""}
                      </strong>
                    </div>
                  )}
                  <div>
                    {isRtl ? "الإجمالي:" : "Total:"}{" "}
                    <strong className="text-[var(--fg)]">
                      {formatCurrency(order.totalAmount, locale, storeConfig.currencyLabel)}
                    </strong>
                  </div>
                </div>

                <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--bg)]">
                  {order.items.map((item) => {
                    const draft = drafts[item.id];
                    if (isEditing && item.canEditItem && draft) {
                      return (
                        <div key={item.id} className="p-3.5 space-y-3">
                          <div className="flex items-center justify-between text-xs font-bold text-[var(--fg)]">
                            <span>{item.productTitleSnapshot}</span>
                            <span>
                              {formatCurrency(
                                item.unitPriceSnapshot * draft.quantity,
                                locale,
                                storeConfig.currencyLabel
                              )}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                            <div className="space-y-1">
                              <label className="block text-[11px] text-[var(--fg-muted)]">{t.color}</label>
                              <select
                                value={draft.selectedColor}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...draft, selectedColor: e.target.value },
                                  }))
                                }
                                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--fg)]"
                              >
                                {item.availableColors.map((c) => (
                                  <option key={c.name} value={c.name}>
                                    {translateColor(c.name, locale)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {item.availableSizes.length > 0 && (
                              <div className="space-y-1">
                                <label className="block text-[11px] text-[var(--fg-muted)]">{t.size}</label>
                                <select
                                  value={draft.selectedSize}
                                  onChange={(e) =>
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: { ...draft, selectedSize: e.target.value },
                                    }))
                                  }
                                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--fg)]"
                                >
                                  {item.availableSizes.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <div className="space-y-1">
                              <label className="block text-[11px] text-[var(--fg-muted)]">
                                {isRtl
                                  ? `الكمية (حد أقصى ${item.maxOrderQuantity})`
                                  : `Qty (max ${item.maxOrderQuantity})`}
                              </label>
                              <div className="inline-flex w-full items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1">
                                <button
                                  type="button"
                                  disabled={draft.quantity <= 1}
                                  onClick={() =>
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: {
                                        ...draft,
                                        quantity: Math.max(1, draft.quantity - 1),
                                      },
                                    }))
                                  }
                                  className="p-1 disabled:opacity-40"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="font-bold tabular-nums">{draft.quantity}</span>
                                <button
                                  type="button"
                                  disabled={draft.quantity >= item.maxOrderQuantity}
                                  onClick={() =>
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: {
                                        ...draft,
                                        quantity: Math.min(item.maxOrderQuantity, draft.quantity + 1),
                                      },
                                    }))
                                  }
                                  className="p-1 disabled:opacity-40"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={item.id} className="flex justify-between p-3 text-xs">
                        <span>
                          {item.productTitleSnapshot} (
                          {item.selectedSize ? `${item.selectedSize} / ` : ""}
                          {translateColor(item.selectedColor, locale)}) × {item.quantity}
                        </span>
                        <span className="font-bold">
                          {formatCurrency(
                            item.unitPriceSnapshot * item.quantity,
                            locale,
                            storeConfig.currencyLabel
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {order.canModify && (
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                    {isEditing ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveEdit(order)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>{isRtl ? "حفظ التعديلات" : "Save Changes"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setEditingOrderId(null)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)]"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{isRtl ? "تراجع" : "Cancel"}</span>
                        </button>
                      </div>
                    ) : confirmCancelId === order.id ? (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 w-full justify-between">
                        <span className="text-xs font-semibold text-rose-700 dark:text-rose-200">
                          {isRtl
                            ? "هل أنت متأكد من إلغاء هذا الطلب؟"
                            : "Are you sure you want to cancel this order?"}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCancelOrder(order)}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            {isBusy
                              ? isRtl ? "جاري الإلغاء..." : "Cancelling..."
                              : isRtl ? "نعم، إلغاء الطلب" : "Yes, Cancel Order"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold"
                          >
                            {isRtl ? "تراجع" : "Back"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {order.items.some((i) => i.canEditItem) && (
                          <button
                            type="button"
                            onClick={() => startEditing(order)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[var(--accent)]" />
                            <span>
                              {isRtl ? "تعديل اللون / المقاس / الكمية" : "Edit Color / Size / Qty"}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{isRtl ? "إلغاء الطلب" : "Cancel Order"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default function MyOrdersPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
          </div>
        }
      >
        <MyOrdersContent />
      </Suspense>
      <StoreFooter />
    </div>
  );
}
