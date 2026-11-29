"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PackageSearch,
  Loader2,
  AlertCircle,
  Pencil,
  XCircle,
  Check,
  X,
  Minus,
  Plus,
} from "lucide-react";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { ALL_ORDER_STATUS_MAP } from "@/lib/constants";
import { useCart, useToast } from "@/components/providers/AppProviders";
import {
  getSavedClientOrders,
  removeSavedClientOrder,
  saveClientOrder,
} from "@/lib/saved-orders";
import type { CustomerOrderDTO } from "@/lib/orders";

interface ItemDraft {
  itemId: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

export default function TrackOrderPage() {
  const { storeConfig } = useCart();
  const { showToast } = useToast();

  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [savedOrders, setSavedOrders] = useState<CustomerOrderDTO[]>([]);
  const [searchedOrder, setSearchedOrder] = useState<CustomerOrderDTO | null>(null);

  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const [confirmCancelCode, setConfirmCancelCode] = useState<string | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const loadSavedOrders = useCallback(async () => {
    setLoadingSaved(true);
    const saved = getSavedClientOrders();
    if (saved.length === 0) {
      setSavedOrders([]);
      setLoadingSaved(false);
      return;
    }

    const loaded: CustomerOrderDTO[] = [];
    for (const entry of saved) {
      try {
        const params = new URLSearchParams({
          code: entry.referenceCode,
          phone: entry.customerPhone,
        });
        const res = await fetch(`/api/orders/track?${params.toString()}`);
        if (res.status === 404) {
          // Order was deleted by admin -> prune from localStorage
          removeSavedClientOrder(entry.referenceCode);
          continue;
        }
        if (res.ok) {
          const data = await res.json();
          if (data.order) loaded.push(data.order);
        }
      } catch {
        // skip transient network error
      }
    }

    setSavedOrders(loaded);
    setLoadingSaved(false);
  }, []);

  useEffect(() => {
    void loadSavedOrders();
  }, [loadSavedOrders]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSearchedOrder(null);
    setLoadingSearch(true);

    try {
      const params = new URLSearchParams({
        code: code.trim(),
        phone: phone.trim(),
      });
      const res = await fetch(`/api/orders/track?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر العثور على الطلب");
        return;
      }
      const found = data.order as CustomerOrderDTO;
      saveClientOrder(found.referenceCode, found.customerPhone);
      setSearchedOrder(found);
      setSavedOrders((prev) => [
        found,
        ...prev.filter((o) => o.referenceCode !== found.referenceCode),
      ]);
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setLoadingSearch(false);
    }
  };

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
    setEditingCode(order.referenceCode);
    setConfirmCancelCode(null);
  };

  const replaceOrderInState = (updated: CustomerOrderDTO) => {
    setSavedOrders((prev) =>
      prev.map((o) => (o.referenceCode === updated.referenceCode ? updated : o))
    );
    if (searchedOrder?.referenceCode === updated.referenceCode) {
      setSearchedOrder(updated);
    }
  };

  const handleSaveEdit = async (order: CustomerOrderDTO) => {
    setBusyCode(order.referenceCode);
    try {
      const editableItems = order.items
        .filter((i) => i.canEditItem && drafts[i.id])
        .map((i) => drafts[i.id]);

      const res = await fetch("/api/orders/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_ITEMS",
          referenceCode: order.referenceCode,
          customerPhone: order.customerPhone,
          items: editableItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذر تعديل الطلب", "error");
        return;
      }
      replaceOrderInState(data.order as CustomerOrderDTO);
      setEditingCode(null);
      showToast("تم تعديل الطلب بنجاح", "success");
    } catch {
      showToast("حدث خطأ أثناء حفظ التعديلات", "error");
    } finally {
      setBusyCode(null);
    }
  };

  const handleCancelOrder = async (order: CustomerOrderDTO) => {
    setBusyCode(order.referenceCode);
    try {
      const res = await fetch("/api/orders/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CANCEL",
          referenceCode: order.referenceCode,
          customerPhone: order.customerPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذر إلغاء الطلب", "error");
        return;
      }
      removeSavedClientOrder(order.referenceCode);
      setSavedOrders((prev) =>
        prev.filter((o) => o.referenceCode !== order.referenceCode)
      );
      if (searchedOrder?.referenceCode === order.referenceCode) {
        setSearchedOrder(null);
      }
      setConfirmCancelCode(null);
      setEditingCode(null);
      showToast("تم إلغاء الطلب وحذفه من قائمتك", "success");
    } catch {
      showToast("حدث خطأ أثناء إلغاء الطلب", "error");
    } finally {
      setBusyCode(null);
    }
  };

  const renderOrderCard = (order: CustomerOrderDTO) => {
    const statusMeta = ALL_ORDER_STATUS_MAP[order.status] || {
      label: order.status,
      badgeClass: "",
    };
    const isEditing = editingCode === order.referenceCode;
    const isBusy = busyCode === order.referenceCode;

    return (
      <div
        key={order.referenceCode}
        className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
          <div>
            <div className="text-xs text-[var(--fg-muted)]">الرقم المرجعي</div>
            <div className="text-lg font-extrabold font-mono text-[var(--fg)]" dir="ltr">
              {order.referenceCode}
            </div>
            <div className="text-[11px] text-[var(--fg-muted)]">
              {new Date(order.createdAt).toLocaleString("ar-EG")}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
        </div>

        <div className="text-sm text-[var(--fg-muted)] space-y-1">
          <div>
            النوع:{" "}
            <strong className="text-[var(--fg)]">
              {order.orderType === "PICKUP" ? "حجز في المحل" : "طلب توصيل"}
            </strong>
          </div>
          {order.deliveryArea && (
            <div>
              العنوان:{" "}
              <strong className="text-[var(--fg)]">
                {order.deliveryArea}
                {order.deliveryAddress ? ` — ${order.deliveryAddress}` : ""}
              </strong>
            </div>
          )}
          <div>
            الإجمالي:{" "}
            <strong className="text-[var(--fg)]">
              {order.totalAmount.toLocaleString("ar-EG")} {storeConfig.currencyLabel}
            </strong>
            {order.deliveryFee > 0 && (
              <span className="text-xs text-[var(--fg-muted)] mr-1">
                (شامل {order.deliveryFee} {storeConfig.currencyLabel} توصيل)
              </span>
            )}
          </div>
        </div>

        {/* Order Items (View or Inline Edit) */}
        <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--bg)]">
          {order.items.map((item) => {
            const draft = drafts[item.id];
            if (isEditing && item.canEditItem && draft) {
              return (
                <div key={item.id} className="p-3.5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--fg)]">
                    <span>{item.productTitleSnapshot}</span>
                    <span>
                      {(item.unitPriceSnapshot * draft.quantity).toLocaleString("ar-EG")}{" "}
                      {storeConfig.currencyLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="space-y-1">
                      <label className="block text-[11px] text-[var(--fg-muted)]">اللون</label>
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
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {item.availableSizes.length > 0 && (
                      <div className="space-y-1">
                        <label className="block text-[11px] text-[var(--fg-muted)]">المقاس</label>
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
                        الكمية (حد أقصى {item.maxOrderQuantity})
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
                  {item.selectedColor}) × {item.quantity}
                </span>
                <span className="font-bold">
                  {(item.unitPriceSnapshot * item.quantity).toLocaleString("ar-EG")}{" "}
                  {storeConfig.currencyLabel}
                </span>
              </div>
            );
          })}
        </div>

        {/* Client Modify / Cancel Actions */}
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
                  <span>حفظ التعديلات</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setEditingCode(null)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)]"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>تراجع</span>
                </button>
              </div>
            ) : confirmCancelCode === order.referenceCode ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 w-full justify-between">
                <span className="text-xs font-semibold text-rose-700 dark:text-rose-200">
                  هل أنت متأكد من إلغاء هذا الطلب؟
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleCancelOrder(order)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {isBusy ? "جاري الإلغاء..." : "نعم، إلغاء الطلب"}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmCancelCode(null)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold"
                  >
                    تراجع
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
                    <span>تعديل اللون / المقاس / الكمية</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmCancelCode(order.referenceCode)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>إلغاء الطلب</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <PackageSearch className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--fg)]">متابعة وإدارة طلباتي</h1>
          <p className="text-sm text-[var(--fg-muted)]">
            تظهر طلباتك الأخيرة تلقائياً هنا، أو يمكنك البحث بالرقم المرجعي ورقم الموبايل.
          </p>
        </div>

        {/* Auto-Loaded Saved Orders */}
        {loadingSaved ? (
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center text-xs text-[var(--fg-muted)] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>جاري تحميل طلباتك المحفوظة...</span>
          </div>
        ) : (
          savedOrders.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-base font-extrabold text-[var(--fg)]">
                طلباتي المحفوظة ({savedOrders.length})
              </h2>
              <div className="space-y-4">{savedOrders.map(renderOrderCard)}</div>
            </section>
          )
        )}

        {/* Manual Search Form */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold text-[var(--fg-muted)]">
            البحث عن طلب برقم مرجعي آخر
          </h2>
          <form
            onSubmit={handleTrack}
            className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[var(--fg)]">
                  الرقم المرجعي
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="TSH-26-XXXXXX"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono text-right text-[var(--fg)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[var(--fg)]">
                  رقم الموبايل
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="010XXXXXXXX"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-right text-[var(--fg)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingSearch}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-60 transition"
            >
              {loadingSearch ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <PackageSearch className="w-4 h-4" />
              )}
              <span>استعلام عن الحالة</span>
            </button>
          </form>

          {error && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-200">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {searchedOrder &&
            !savedOrders.some((o) => o.referenceCode === searchedOrder.referenceCode) &&
            renderOrderCard(searchedOrder)}
        </section>
      </main>

      <StoreFooter />
    </div>
  );
}
