"use client";

import { OverlayDialog } from "@/components/ui/OverlayDialog";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { localizePath } from '@/lib/seo';
import { useSearchParams } from "next/navigation";
import {
  PackageSearch,
  Loader2,
  Pencil,
  XCircle,
  Check,
  X,
  CheckCircle2,
  ShoppingBag,
  MapPin,
  RotateCcw,
  Plus,
  Trash2,
  CreditCard,
} from "lucide-react";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { GoogleLogo } from "@/components/layout/GoogleLogo";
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
import { PAYMENT_STATUS_LABELS, type CustomerOrderDTO } from "@/lib/orders";

interface ItemDraft {
  itemId: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

interface AddressDTO {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  area: string;
  streetAddress: string;
  notes: string | null;
  isDefault: boolean;
}

interface ReturnDTO {
  id: string;
  referenceCode: string;
  orderId: string;
  orderReferenceCode: string;
  type: "RETURN" | "EXCHANGE";
  reason: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

const RETURN_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  PENDING: { ar: "قيد المراجعة", en: "Pending" },
  APPROVED: { ar: "مقبول", en: "Approved" },
  RECEIVED: { ar: "تم الاستلام", en: "Received" },
  COMPLETED: { ar: "مكتمل", en: "Completed" },
  REJECTED: { ar: "مرفوض", en: "Rejected" },
};

function MyOrdersContent() {
  const searchParams = useSearchParams();
  const justPlaced = searchParams.get("placed") === "1";
  const paidFlag = searchParams.get("paid");
  const initialTab = (searchParams.get("tab") as "orders" | "addresses" | "returns") || "orders";

  const { storeConfig } = useCart();
  const { customer, authLoading, signInWithGoogle } = useCustomerAuth();
  const { locale, isRtl, t } = useLocale();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"orders" | "addresses" | "returns">(initialTab);
  const [orders, setOrders] = useState<CustomerOrderDTO[]>([]);
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [returns, setReturns] = useState<ReturnDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Return modal state
  const [returnModalOrder, setReturnModalOrder] = useState<CustomerOrderDTO | null>(null);
  const [returnType, setReturnType] = useState<"RETURN" | "EXCHANGE">("EXCHANGE");
  const [returnItems, setReturnItems] = useState<string[]>([]);
  const [returnReason, setReturnReason] = useState("");
  const [returnReplacementSize, setReturnReplacementSize] = useState("");
  const [returnReplacementColor, setReturnReplacementColor] = useState("");

  // Add address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrName, setAddrName] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrArea, setAddrArea] = useState(storeConfig.allowedDeliveryAreas[0] || "مدينة نصر");
  const [addrStreet, setAddrStreet] = useState("");

  const fetchAll = useCallback(async () => {
    if (!customer) {
      setOrders([]);
      setAddresses([]);
      setReturns([]);
      return;
    }
    setLoading(true);
    try {
      const [ordersRes, addrRes, retRes] = await Promise.all([
        fetch("/api/orders/my", { cache: "no-store" }),
        fetch("/api/account/addresses", { cache: "no-store" }),
        fetch("/api/returns", { cache: "no-store" }),
      ]);
      if (ordersRes.ok) {
        const d = await ordersRes.json();
        setOrders(Array.isArray(d.orders) ? d.orders : []);
      }
      if (addrRes.ok) {
        const d = await addrRes.json();
        setAddresses(Array.isArray(d.addresses) ? d.addresses : []);
      }
      if (retRes.ok) {
        const d = await retRes.json();
        setReturns(Array.isArray(d.returns) ? d.returns : []);
      }
    } finally {
      setLoading(false);
    }
  }, [customer]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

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
        body: JSON.stringify({ action: "UPDATE_ITEMS", orderId: order.id, items: editableItems }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || (isRtl ? "تعذر تعديل الطلب" : "Update failed"), "error");
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order : o)));
      setEditingOrderId(null);
      showToast(isRtl ? "تم تعديل الطلب بنجاح" : "Order updated", "success");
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
        body: JSON.stringify({ action: "CANCEL", orderId: order.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || (isRtl ? "تعذر إلغاء الطلب" : "Cancel failed"), "error");
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order : o)));
      setConfirmCancelId(null);
      showToast(isRtl ? "تم إلغاء الطلب" : "Order cancelled", "success");
    } finally {
      setBusyId(null);
    }
  };

  async function submitReturnRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!returnModalOrder) return;
    setBusyId(returnModalOrder.id);
    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: returnModalOrder.id,
          type: returnType,
          reason: returnReason,
          items: returnModalOrder.items.filter(it => returnItems.includes(it.id)).map((it) => ({
            orderItemId: it.id,
            productId: it.productId,
            title: it.productTitleSnapshot,
            quantity: it.quantity,
            currentSize: it.selectedSize,
            currentColor: it.selectedColor,
            replacementSize: returnType === "EXCHANGE" ? returnReplacementSize : "",
            replacementColor: returnType === "EXCHANGE" ? returnReplacementColor : "",
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || (isRtl ? "تعذر إرسال الطلب" : "Failed"), "error");
        return;
      }
      showToast(isRtl ? "تم إرسال طلب الإرجاع/الاستبدال!" : "Request submitted!", "success");
      setReturnModalOrder(null);
      setReturnReason("");
      setActiveTab("returns");
      void fetchAll();
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel,
        recipientName: addrName || customer?.name || "",
        phone: addrPhone,
        area: addrArea,
        streetAddress: addrStreet,
        isDefault: addresses.length === 0,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || (isRtl ? "تعذر حفظ العنوان" : "Failed to save address"), "error");
      return;
    }
    setShowAddrForm(false);
    setAddrStreet("");
    showToast(isRtl ? "تم حفظ العنوان!" : "Address saved!", "success");
    void fetchAll();
  }

  async function handleDeleteAddress(id: string) {
    const res = await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function handleSetDefaultAddress(id: string) {
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) {
      void fetchAll();
    }
  }

  return (
    <main className="page-wrap flex-1 py-10 space-y-6">
      <div className="space-y-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <PackageSearch className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--fg)]">
          {isRtl ? "حسابي وطلباتي" : "My Account & Orders"}
        </h1>
      </div>

      {(justPlaced || paidFlag === "1") && !bannerDismissed && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-600/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              {paidFlag === "1"
                ? isRtl ? "تم تأكيد الدفع بنجاح!" : "Payment confirmed successfully!"
                : isRtl ? "تم استلام طلبك بنجاح وحفظه في حسابك!" : "Your order has been placed!"}
            </span>
          </div>
          <button type="button" onClick={() => setBannerDismissed(true)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!authLoading && !customer ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center space-y-4">
          <p className="text-sm text-[var(--fg-muted)]">
            {isRtl
              ? "سجّل الدخول بحساب جوجل لاستعراض طلباتك، عناوينك المحفوظة، وطلبات الإرجاع."
              : "Sign in with Google to view your orders, saved addresses, and returns."}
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
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-6 py-3 text-sm font-bold text-[var(--fg)] hover:border-[var(--accent)] transition"
          >
            <GoogleLogo className="w-4 h-4" />
            <span>{isRtl ? "المتابعة بحساب Google" : "Continue with Google"}</span>
          </button>
        </div>
      ) : (
        <>
          {/* 3 Clean Tabs */}
          <div className="flex gap-2 overflow-x-auto border-b border-[var(--border)] pb-2">
            {(
              [
                { key: "orders", label: isRtl ? `طلباتي (${orders.length})` : `Orders (${orders.length})`, icon: PackageSearch },
                { key: "addresses", label: isRtl ? `عناويني (${addresses.length})` : `Addresses (${addresses.length})`, icon: MapPin },
                { key: "returns", label: isRtl ? `المرتجعات (${returns.length})` : `Returns (${returns.length})`, icon: RotateCcw },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  aria-pressed={activeTab === tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                    activeTab === tab.key
                      ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
            </div>
          ) : activeTab === "orders" ? (
            orders.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-12 text-center space-y-3">
                <ShoppingBag className="w-10 h-10 mx-auto text-[var(--fg-muted)]" />
                <p className="font-bold text-[var(--fg)]">
                  {isRtl ? "لا توجد طلبات حتى الآن" : "No orders yet"}
                </p>
                <Link href={localizePath('/#catalog', locale)} className="inline-flex rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-fg)]">
                  {t.browseProducts}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const statusMeta = ALL_ORDER_STATUS_MAP[order.status];
                  const statusLabel = ORDER_STATUS_LABELS[order.status]?.[locale] || order.status;
                  const payMeta = PAYMENT_STATUS_LABELS[order.paymentStatus] || PAYMENT_STATUS_LABELS.UNPAID;
                  const isEditing = editingOrderId === order.id;

                  return (
                    <article key={order.id} className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-extrabold text-[var(--fg)]" dir="ltr">
                              {order.referenceCode}
                            </span>
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta?.badgeClass || ""}`}>
                              {statusLabel}
                            </span>
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${payMeta.badgeClass}`}>
                              {isRtl ? payMeta.ar : payMeta.en}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--fg-muted)] mt-1">
                            {order.orderType === "PICKUP"
                              ? `${isRtl ? "استلام من الفرع" : "Pickup"}${order.pickupBranchNameAr ? ` — ${isRtl ? order.pickupBranchNameAr : order.pickupBranchNameEn}` : ""}`
                              : `${isRtl ? "توصيل" : "Delivery"} — ${translateArea(order.deliveryArea || "", locale)}`}
                          </p>
                        </div>
                        <div className="text-end">
                          <span className="text-base font-extrabold text-[var(--fg)]">
                            {formatCurrency(order.totalAmount, locale, storeConfig.currencyLabel)}
                          </span>
                          {order.couponCode && order.discountAmount > 0 && (
                            <span className="block text-[11px] text-emerald-600">
                              {order.couponCode} (-{formatCurrency(order.discountAmount, locale)})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        {order.items.map((item) => {
                          const draft = drafts[item.id];
                          return (
                            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                              <div className="min-w-0">
                                <p className="font-bold text-[var(--fg)]">{item.productTitleSnapshot}</p>
                                <p className="text-[var(--fg-muted)]">
                                  {item.selectedSize ? `${t.size}: ${item.selectedSize} • ` : ""}
                                  {item.selectedColor ? `${t.color}: ${translateColor(item.selectedColor, locale)} • ` : ""}
                                  {isRtl ? "الكمية:" : "Qty:"} {item.quantity}
                                </p>
                              </div>
                              {isEditing && item.canEditItem && draft && (
                                <div className="flex flex-wrap items-center gap-2">
                                  {item.availableSizes.length > 0 && (
                                    <select
                                      value={draft.selectedSize}
                                      onChange={(e) => setDrafts((p) => ({ ...p, [item.id]: { ...draft, selectedSize: e.target.value } }))}
                                      className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-xs"
                                    >
                                      {item.availableSizes.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                  )}
                                  {item.availableColors.length > 0 && (
                                    <select
                                      value={draft.selectedColor}
                                      onChange={(e) => setDrafts((p) => ({ ...p, [item.id]: { ...draft, selectedColor: e.target.value } }))}
                                      className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-xs"
                                    >
                                      {item.availableColors.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                                    </select>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {order.paymentStatus === "PENDING" && (
                          <Link
                            href={`/checkout/pay/${encodeURIComponent(order.referenceCode)}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)]"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{isRtl ? "إتمام الدفع" : "Complete Payment"}</span>
                          </Link>
                        )}
                        {order.canModify && !isEditing && (
                          <button
                            type="button"
                            onClick={() => startEditing(order)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{isRtl ? "تعديل" : "Edit"}</span>
                          </button>
                        )}
                        {isEditing && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={() => void handleSaveEdit(order)}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isRtl ? "حفظ" : "Save"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingOrderId(null)}
                              className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold"
                            >
                              {isRtl ? "إلغاء" : "Cancel"}
                            </button>
                          </>
                        )}
                        {order.canModify && confirmCancelId !== order.id && (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(order.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{isRtl ? "إلغاء الطلب" : "Cancel Order"}</span>
                          </button>
                        )}
                        {confirmCancelId === order.id && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => void handleCancelOrder(order)}
                            className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white"
                          >
                            {isRtl ? "تأكيد الإلغاء" : "Confirm Cancel"}
                          </button>
                        )}
                        {order.canRequestReturn && (
                          <button
                            type="button"
                            onClick={() => {
                              setReturnItems(order.items.map(item => item.id));
                              setReturnModalOrder(order);
                              setReturnType("EXCHANGE");
                              setReturnReason("");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs font-bold text-[var(--accent)]"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{isRtl ? "طلب إرجاع / استبدال" : "Request Return / Exchange"}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : activeTab === "addresses" ? (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isRtl ? "إضافة عنوان جديد" : "Add Address"}</span>
                </button>
              </div>

              {showAddrForm && (
                <form onSubmit={handleAddAddress} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder={isRtl ? "تسمية (المنزل / العمل)" : "Label (Home / Work)"}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                    />
                    <input
                      required
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      placeholder={isRtl ? "اسم المستلم" : "Recipient Name"}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                    />
                    <input
                      required
                      dir="ltr"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      placeholder="010XXXXXXXX"
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                    />
                    <select
                      value={addrArea}
                      onChange={(e) => setAddrArea(e.target.value)}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                    >
                      {storeConfig.allowedDeliveryAreas.map((a) => (
                        <option key={a} value={a}>{translateArea(a, locale)}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    required
                    minLength={6}
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder={isRtl ? "العنوان التفصيلي" : "Detailed Street Address"}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  />
                  <button type="submit" className="rounded-xl bg-[var(--fg)] px-4 py-2 text-xs font-bold text-[var(--bg)]">
                    {isRtl ? "حفظ العنوان" : "Save Address"}
                  </button>
                </form>
              )}

              {addresses.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--fg-muted)]">
                  {isRtl ? "لا توجد عناوين محفوظة بعد." : "No saved addresses yet."}
                </p>
              ) : (
                addresses.map((addr) => (
                  <div key={addr.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[var(--fg)]">{addr.label}</span>
                        {addr.isDefault && (
                          <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                            {isRtl ? "العنوان الافتراضي" : "Default Address"}
                          </span>
                        )}
                      </div>
                      <p className="text-[var(--fg-muted)]">{addr.recipientName} • <span dir="ltr">{addr.phone}</span></p>
                      <p className="text-[var(--fg-muted)]">{translateArea(addr.area, locale)} — {addr.streetAddress}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => void handleSetDefaultAddress(addr.id)}
                          className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] font-semibold"
                        >
                          {isRtl ? "تعيين افتراضي" : "Set Default"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeleteAddress(addr.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {returns.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--fg-muted)]">
                  {isRtl ? "لا توجد طلبات إرجاع أو استبدال." : "No return or exchange requests yet."}
                </p>
              ) : (
                returns.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-sm text-[var(--fg)]" dir="ltr">{r.referenceCode}</span>
                      <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-bold">
                        {RETURN_STATUS_LABELS[r.status]?.[locale] || r.status}
                      </span>
                    </div>
                    <p className="text-[var(--fg-muted)]">
                      {isRtl ? "الطلب:" : "Order:"} <span dir="ltr" className="font-semibold">{r.orderReferenceCode}</span> •{" "}
                      {r.type === "RETURN" ? (isRtl ? "إرجاع" : "Return") : (isRtl ? "استبدال" : "Exchange")}
                    </p>
                    <p className="text-[var(--fg)]">{r.reason}</p>
                    {r.adminNote && (
                      <p className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-2.5 text-[var(--fg-muted)]">
                        {isRtl ? "ملاحظة الإدارة:" : "Admin note:"} {r.adminNote}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* Return / Exchange Request Modal */}
      {returnModalOrder && (
        <OverlayDialog open onClose={() => setReturnModalOrder(null)} title={isRtl ? "طلب إرجاع / استبدال" : "Request Return / Exchange"} closeLabel={isRtl ? "إغلاق" : "Close"}>
          <form onSubmit={submitReturnRequest} className="space-y-4 p-6">
            <p className="text-xs text-[var(--fg-muted)]" dir="ltr">{returnModalOrder.referenceCode}</p>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-semibold">{isRtl ? "القطع" : "Items"}</legend>
              {returnModalOrder.items.map(item => <label key={item.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={returnItems.includes(item.id)} onChange={e => setReturnItems(prev => e.target.checked ? [...prev, item.id] : prev.filter(id => id !== item.id))} />
                {item.productTitleSnapshot} · {item.quantity}
              </label>)}
            </fieldset>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setReturnType("EXCHANGE")}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${returnType === "EXCHANGE" ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)]"}`}
              >
                {isRtl ? "استبدال مقاس/لون" : "Exchange Size/Color"}
              </button>
              <button
                type="button"
                onClick={() => setReturnType("RETURN")}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${returnType === "RETURN" ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)]"}`}
              >
                {isRtl ? "إرجاع" : "Return"}
              </button>
            </div>
            {returnType === "EXCHANGE" && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  aria-label={isRtl ? "المقاس البديل" : "New size"}
                  value={returnReplacementSize}
                  onChange={(e) => setReturnReplacementSize(e.target.value)}
                  placeholder={isRtl ? "المقاس البديل" : "New Size"}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                />
                <input
                  aria-label={isRtl ? "اللون البديل" : "New color"}
                  value={returnReplacementColor}
                  onChange={(e) => setReturnReplacementColor(e.target.value)}
                  placeholder={isRtl ? "اللون البديل" : "New Color"}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                />
              </div>
            )}
            <textarea
              aria-label={isRtl ? "سبب الطلب" : "Request reason"}
              required
              minLength={5}
              rows={3}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder={isRtl ? "وضح سبب الطلب..." : "Explain the reason for your request..."}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={busyId === returnModalOrder.id || returnItems.length === 0}
              className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-bold text-[var(--accent-fg)]"
            >
              {isRtl ? "إرسال الطلب" : "Submit Request"}
            </button>
          </form>
        </OverlayDialog>
      )}
    </main>
  );
}

export default function OrdersPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <Suspense fallback={<div className="flex-1 py-20 text-center text-sm text-[var(--fg-muted)]">...</div>}>
        <MyOrdersContent />
      </Suspense>
      <StoreFooter />
    </div>
  );
}
