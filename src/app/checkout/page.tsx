"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Store,
  Truck,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { useCart, useCustomerAuth, useLocale, useToast } from "@/components/providers/AppProviders";
import { formatCurrency, localizeProduct, translateArea, translateColor } from "@/lib/i18n";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { GoogleLogo } from "@/components/layout/GoogleOneTapCorner";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart, storeConfig } = useCart();
  const { customer, authLoading, signInWithGoogle } = useCustomerAuth();
  const { locale, isRtl, t } = useLocale();
  const { showToast } = useToast();
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const [orderType, setOrderType] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [customerName, setCustomerName] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (customer && !customerName) {
      setCustomerName(customer.name);
    }
  }, [customer, customerName]);
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryArea, setDeliveryArea] = useState(
    storeConfig.allowedDeliveryAreas[0] || ""
  );
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const deliveryFee = orderType === "DELIVERY" ? storeConfig.deliveryFeeEgp : 0;
  const grandTotal = subtotal + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg(isRtl ? "سلة المشتريات فارغة." : "Your cart is empty.");
      return;
    }

    if (orderType === "DELIVERY" && !deliveryArea) {
      setErrorMsg(isRtl ? "يرجى اختيار منطقة التوصيل المتاحة." : "Please select an available delivery zone.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType,
          customerName,
          customerPhone,
          deliveryArea: orderType === "DELIVERY" ? deliveryArea : null,
          deliveryAddress: orderType === "DELIVERY" ? deliveryAddress : null,
          notes: notes || null,
          items: items.map((item) => ({
            productId: item.productId,
            selectedSize: item.selectedSize,
            selectedColor: item.selectedColor,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg =
          data.error ||
          (isRtl ? "تعذر إتمام الطلب. يرجى مراجعة البيانات." : "Could not place order. Please check your details.");
        setErrorMsg(msg);
        showToast(msg, "error");
        return;
      }

      clearCart();
      showToast(isRtl ? "تم تسجيل طلبك بنجاح!" : "Order placed successfully!", "success");
      router.push("/orders?placed=1");
    } catch {
      setErrorMsg(
        isRtl
          ? "حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى."
          : "Network error. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const areasDisplay = storeConfig.allowedDeliveryAreas
    .map((a) => translateArea(a, locale))
    .join(isRtl ? "، " : ", ");
  const addressDisplay = isRtl
    ? storeConfig.address
    : "Nasr City, Cairo — Main Shopping District (Demo Branch)";
  const hoursDisplay = isRtl ? storeConfig.hours : "Daily 10:00 AM – 11:00 PM";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">
              {t.checkout}
            </h1>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              {isRtl
                ? "أدخل بياناتك لاختيار الحجز في المحل أو التوصيل."
                : "Enter your details to choose in-store pickup or home delivery."}
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            <BackArrow className="w-4 h-4" />
            <span>{isRtl ? "العودة للمتجر" : "Back to Store"}</span>
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] py-16 px-6 text-center space-y-4">
            <ShoppingBag className="w-12 h-12 mx-auto text-[var(--fg-muted)]" />
            <h2 className="text-xl font-bold text-[var(--fg)]">{t.emptyCartTitle}</h2>
            <p className="text-sm text-[var(--fg-muted)]">{t.emptyCartDesc}</p>
            <Link
              href="/"
              className="inline-flex rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--accent-fg)]"
            >
              {t.browseProducts}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Form */}
            <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
              {errorMsg && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-200">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Order Type Selector */}
              <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
                <h2 className="text-base font-bold text-[var(--fg)]">
                  {isRtl ? "١. اختر طريقة الاستلام" : "1. Choose Fulfillment Method"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setOrderType("PICKUP")}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-start transition ${
                      orderType === "PICKUP"
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/50"
                    }`}
                  >
                    <Store className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-[var(--fg)]">
                        {isRtl ? "حجز في المحل" : "In-Store Pickup"}
                      </div>
                      <div className="text-xs text-[var(--fg-muted)] mt-0.5">
                        {isRtl ? `استلام مجاني من الفرع — ${hoursDisplay}` : `Free pickup — ${hoursDisplay}`}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOrderType("DELIVERY")}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-start transition ${
                      orderType === "DELIVERY"
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/50"
                    }`}
                  >
                    <Truck className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-[var(--fg)]">
                        {isRtl ? "طلب توصيل" : "Home Delivery"}
                      </div>
                      <div className="text-xs text-[var(--fg-muted)] mt-0.5">
                        {isRtl
                          ? `رسوم ثابتة ${storeConfig.deliveryFeeEgp} ${storeConfig.currencyLabel} — داخل ${areasDisplay}`
                          : `Flat fee ${storeConfig.deliveryFeeEgp} EGP — ${areasDisplay}`}
                      </div>
                    </div>
                  </button>
                </div>

                {orderType === "PICKUP" ? (
                  <div className="border-s-2 border-[var(--accent)] ps-3 py-1 text-xs text-[var(--fg-muted)] flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[var(--fg)]">
                        {isRtl ? "عنوان الاستلام:" : "Pickup Address:"}
                      </strong>{" "}
                      {addressDisplay}
                    </span>
                  </div>
                ) : (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-800 dark:text-amber-200">
                    {isRtl ? (
                      <>
                        خدمة التوصيل متاحة حالياً حصرياً داخل: <strong>{areasDisplay}</strong>. الطلبات خارج هذا النطاق غير مدعومة للتوصيل ويمكن حجزها للاستلام من المحل.
                      </>
                    ) : (
                      <>
                        Delivery is currently available exclusively within: <strong>{areasDisplay}</strong>. Orders outside these zones can be reserved for free in-store pickup.
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Customer Details */}
              <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
                <h2 className="text-base font-bold text-[var(--fg)]">
                  {isRtl ? "٢. بيانات العميل" : "2. Customer Details"}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[var(--fg)]">
                      {isRtl ? "الاسم" : "Full Name"} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[var(--fg)]">
                      {isRtl ? "رقم الموبايل" : "Mobile Number"} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="010XXXXXXXX"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-start text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                    />
                  </div>
                </div>

                {orderType === "DELIVERY" && (
                  <div className="space-y-4 pt-2 border-t border-[var(--border)]">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--fg)]">
                        {isRtl ? "المنطقة الجغرافية للتوصيل" : "Delivery Area"}{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <select
                        required
                        value={deliveryArea}
                        onChange={(e) => setDeliveryArea(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                      >
                        {storeConfig.allowedDeliveryAreas.map((area) => (
                          <option key={area} value={area}>
                            {translateArea(area, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--fg)]">
                        {isRtl ? "العنوان التفصيلي" : "Detailed Address"}{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        minLength={8}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder={
                          isRtl
                            ? "اسم الشارع، رقم المنزل أو علامة مميزة"
                            : "Street name, building number, or landmark"
                        }
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[var(--fg)]">
                    {isRtl ? "ملاحظات إضافية (اختياري)" : "Additional Notes (Optional)"}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      isRtl
                        ? "أي تفاصيل حول موعد الاستلام أو التوصيل..."
                        : "Any preferred pickup or delivery timing..."
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                  />
                </div>
              </div>

              {!authLoading && !customer ? (
                <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-5 space-y-3">
                  <div className="text-sm font-bold text-[var(--fg)]">
                    {isRtl
                      ? "سجّل الدخول بحساب جوجل لإتمام الطلب"
                      : "Sign in with Google to Complete Your Order"}
                  </div>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    {isRtl
                      ? "سيتم ربط طلبك بحسابك مباشرة لتتمكن من متابعته وتعديله في أي وقت بدون الحاجة لحفظ أرقام مرجعية."
                      : "Your order will be linked directly to your Google account so you can track or edit it anytime."}
                  </p>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={async () => {
                      setSigningIn(true);
                      try {
                        await signInWithGoogle("/checkout");
                      } finally {
                        setSigningIn(false);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-bold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition shadow-sm"
                  >
                    <GoogleLogo className="w-4 h-4" />
                    <span>
                      {signingIn
                        ? isRtl ? "جاري تسجيل الدخول..." : "Signing in..."
                        : isRtl ? "المتابعة بحساب Google" : "Continue with Google"}
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || authLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 py-4 text-base font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-60 transition shadow-md"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>{isRtl ? "جاري تأكيد الطلب..." : "Placing Order..."}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>
                        {isRtl
                          ? `تأكيد ${orderType === "PICKUP" ? "الحجز في المحل" : "طلب التوصيل"}`
                          : `Confirm ${orderType === "PICKUP" ? "In-Store Pickup" : "Delivery Order"}`}{" "}
                        ({formatCurrency(grandTotal, locale, storeConfig.currencyLabel)})
                      </span>
                    </>
                  )}
                </button>
              )}
            </form>

            {/* Summary */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5">
                <h2 className="text-base font-bold text-[var(--fg)]">
                  {isRtl ? "ملخص الطلب" : "Order Summary"} ({items.length})
                </h2>

                <div className="space-y-3 max-h-80 overflow-y-auto pe-1">
                  {items.map((item) => {
                    const displayTitle = localizeProduct(
                      { slug: item.slug, title: item.title, description: "", categoryType: "" },
                      locale
                    ).title;
                    return (
                    <div
                      key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                      className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5"
                    >
                      <img
                        src={item.image}
                        alt={displayTitle}
                        className="h-14 w-14 rounded-lg object-cover bg-[var(--bg-subtle)]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-[var(--fg)] line-clamp-1">
                          {displayTitle}
                        </div>
                        <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                          {item.selectedSize ? `${t.size}: ${item.selectedSize} • ` : ""}
                          {t.color}: {translateColor(item.selectedColor, locale)} •{" "}
                          {isRtl ? "الكمية:" : "Qty:"} {item.quantity}
                        </div>
                      </div>
                      <div className="text-xs font-bold text-[var(--fg)] shrink-0">
                        {formatCurrency(item.price * item.quantity, locale, storeConfig.currencyLabel)}
                      </div>
                    </div>
                  );
                  })}
                </div>

                <div className="border-t border-[var(--border)] pt-4 space-y-2 text-sm">
                  {orderType === "DELIVERY" && (
                    <>
                      <div className="flex justify-between text-[var(--fg-muted)]">
                        <span>{t.subtotal}</span>
                        <span>{formatCurrency(subtotal, locale, storeConfig.currencyLabel)}</span>
                      </div>
                      <div className="flex justify-between text-[var(--fg-muted)]">
                        <span>{t.deliveryFee}</span>
                        <span>{formatCurrency(deliveryFee, locale, storeConfig.currencyLabel)}</span>
                      </div>
                    </>
                  )}
                  <div
                    className={`flex justify-between text-base font-extrabold text-[var(--fg)] ${
                      orderType === "DELIVERY" ? "border-t border-[var(--border)] pt-3" : ""
                    }`}
                  >
                    <span>{isRtl ? "الإجمالي النهائي" : "Total"}</span>
                    <span>{formatCurrency(grandTotal, locale, storeConfig.currencyLabel)}</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <StoreFooter />
    </div>
  );
}
