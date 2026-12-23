"use client";

import { localizePath } from "@/lib/seo";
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
  Tag,
  CreditCard,
  Banknote,
  Smartphone,
  X,
} from "lucide-react";
import { useCart, useCustomerAuth, useLocale, useToast } from "@/components/providers/AppProviders";
import { formatCurrency, localizeProduct, translateArea, translateColor } from "@/lib/i18n";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { GoogleLogo } from "@/components/layout/GoogleLogo";

interface BranchOption {
  id: string;
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
  bookingPhone: string;
  hoursAr: string;
  hoursEn: string;
}

interface SavedAddressOption {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  area: string;
  streetAddress: string;
  notes: string | null;
  isDefault: boolean;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart, storeConfig, setDrawerOpen } = useCart();
  const { customer, authLoading, signInWithGoogle } = useCustomerAuth();
  const { locale, isRtl, t } = useLocale();
  const { showToast } = useToast();
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const [orderType, setOrderType] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "PAYMOB_CARD" | "APPLE_PAY">("COD");
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [pickupBranchId, setPickupBranchId] = useState<string>("");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressOption[]>([]);
  const [saveAddress, setSaveAddress] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryArea, setDeliveryArea] = useState(
    storeConfig.allowedDeliveryAreas[0] || ""
  );
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    titleAr: string;
    titleEn: string;
    discountAmount: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    fetch("/api/branches")
      .then((res) => (res.ok ? res.json() : { branches: [] }))
      .then((data) => {
        const list = (data.branches || []) as BranchOption[];
        setBranches(list);
        if (list.length > 0 && !pickupBranchId) {
          setPickupBranchId(list[0].id);
        }
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!customer) return;
    if (!customerName) setCustomerName(customer.name);

    fetch("/api/account/profile")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (data.user?.defaultPhone && !customerPhone) {
          setCustomerPhone(data.user.defaultPhone);
        }
      })
      .catch(() => undefined);

    fetch("/api/account/addresses")
      .then((res) => (res.ok ? res.json() : { addresses: [] }))
      .then((data) => {
        const list = (data.addresses || []) as SavedAddressOption[];
        setSavedAddresses(list);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer]);

  const deliveryFee = orderType === "DELIVERY" ? storeConfig.deliveryFeeEgp : 0;
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const grandTotal = Math.max(0, subtotal - discountAmount + deliveryFee);

  async function applyCoupon() {
    setCouponError(null);
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput, subtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(isRtl ? data.errorAr || "كود غير صالح" : data.errorEn || "Invalid code");
        return;
      }
      setAppliedCoupon({
        code: data.coupon.code,
        titleAr: data.coupon.titleAr,
        titleEn: data.coupon.titleEn,
        discountAmount: data.discountAmount,
      });
      showToast(isRtl ? "تم تطبيق كود الخصم!" : "Promo code applied!", "success");
    } finally {
      setCouponLoading(false);
    }
  }

  function applySavedAddress(addr: SavedAddressOption) {
    setCustomerName(addr.recipientName);
    setCustomerPhone(addr.phone);
    if (storeConfig.allowedDeliveryAreas.includes(addr.area)) {
      setDeliveryArea(addr.area);
    }
    setDeliveryAddress(addr.streetAddress);
    if (addr.notes) setNotes(addr.notes);
  }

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
          paymentMethod,
          pickupBranchId: orderType === "PICKUP" ? pickupBranchId || null : null,
          couponCode: appliedCoupon?.code || null,
          saveAddress: orderType === "DELIVERY" && saveAddress,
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

      setPlaced(true);
      clearCart();
      if (data.redirectUrl) {
        router.push(data.redirectUrl);
        return;
      }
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

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />

      <main className="page-wrap flex-1 py-10">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">
              {t.checkout}
            </h1>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              {isRtl
                ? "أكمل خطوات الاستلام وبياناتك وطريقة الدفع."
                : "Complete fulfillment, customer details, and payment method."}
            </p>
          </div>
          <Link
            href="#cart"
            onClick={(e) => { e.preventDefault(); setDrawerOpen(true); }}
            className="ui-button ui-secondary"
          >
            <BackArrow className="w-4 h-4" />
            <span>{isRtl ? "العودة للسلة" : "Back to cart"}</span>
          </Link>
        </div>

        {items.length === 0 && !placed ? (
          <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] py-16 px-6 text-center space-y-4">
            <ShoppingBag className="w-12 h-12 mx-auto text-[var(--fg-muted)]" />
            <h2 className="text-xl font-bold text-[var(--fg)]">{t.emptyCartTitle}</h2>
            <p className="text-sm text-[var(--fg-muted)]">{t.emptyCartDesc}</p>
            <Link
              href={localizePath("/#catalog", locale)}
              className="inline-flex rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--accent-fg)]"
            >
              {t.browseProducts}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Form */}
            {authLoading ? (
              <div className="lg:col-span-7 flex justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
              </div>
            ) : !customer ? (
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-5 space-y-3">
                  <div className="text-sm font-bold text-[var(--fg)]">
                    {isRtl
                      ? "سجّل الدخول بحساب جوجل أولاً"
                      : "Sign in with Google First"}
                  </div>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    {isRtl
                      ? "سيتم ربط طلبك بحسابك مباشرة لتتمكن من متابعته وتعديله في أي وقت."
                      : "Your order will be linked directly to your account so you can track or manage it anytime."}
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
              </div>
            ) : (
            <form id="checkout-form" onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
              <nav aria-label={isRtl ? "أقسام الطلب" : "Checkout sections"} className="flex flex-wrap gap-2">
                <a href="#fulfillment" className="ui-button ui-secondary">{isRtl ? "الاستلام" : "Fulfillment"}</a>
                <a href="#details" className="ui-button ui-secondary">{isRtl ? "البيانات" : "Details"}</a>
                <a href="#payment" className="ui-button ui-secondary">{isRtl ? "الدفع" : "Payment"}</a>
              </nav>
              {errorMsg && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-200">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Step 1: Fulfillment */}
              <div id="fulfillment" className="scroll-mt-24 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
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
                        {isRtl ? "حجز في المحل (مجاناً)" : "In-Store Pickup (Free)"}
                      </div>
                      <div className="text-xs text-[var(--fg-muted)] mt-0.5">
                        {isRtl ? "اختر الفرع المناسب واستلم طلبك" : "Pick up from your preferred branch"}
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
                          ? `رسوم ثابتة ${storeConfig.deliveryFeeEgp} ج.م — داخل ${areasDisplay}`
                          : `Flat fee ${storeConfig.deliveryFeeEgp} EGP — ${areasDisplay}`}
                      </div>
                    </div>
                  </button>
                </div>

                {orderType === "PICKUP" && branches.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <label className="block text-xs font-bold text-[var(--fg)]">
                      {isRtl ? "اختر فرع الاستلام" : "Choose Pickup Branch"}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {branches.map((branch) => (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => setPickupBranchId(branch.id)}
                          className={`rounded-xl border p-3 text-start text-xs transition ${
                            pickupBranchId === branch.id
                              ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                              : "border-[var(--border)] bg-[var(--bg)]"
                          }`}
                        >
                          <div className="font-bold text-[var(--fg)]">
                            {isRtl ? branch.nameAr : branch.nameEn}
                          </div>
                          <div className="text-[var(--fg-muted)] mt-0.5 flex items-start gap-1">
                            <MapPin className="w-3 h-3 shrink-0 mt-0.5 text-[var(--accent)]" />
                            <span>{isRtl ? branch.addressAr : branch.addressEn}</span>
                          </div>
                          <div className="text-[var(--fg-muted)] mt-1">
                            {isRtl ? branch.hoursAr : branch.hoursEn} •{" "}
                            <span dir="ltr">{branch.bookingPhone}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Customer Details */}
              <div id="details" className="scroll-mt-24 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
                <h2 className="text-base font-bold text-[var(--fg)]">
                  {isRtl ? "٢. بيانات العميل" : "2. Customer Details"}
                </h2>

                {orderType === "DELIVERY" && savedAddresses.length > 0 && (
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-[var(--fg-muted)]">
                      {isRtl ? "اختيار سريع من عناوينك المحفوظة:" : "Quick-fill from saved addresses:"}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] transition"
                        >
                          {addr.label} — {translateArea(addr.area, locale)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="checkout-customerName" className="block text-xs font-semibold text-[var(--fg)]">
                      {isRtl ? "الاسم" : "Full Name"} <span className="text-rose-500">*</span>
                    </label>
                    <input id="checkout-customerName"
                      type="text"
                      required
                      minLength={3}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="checkout-customerPhone" className="block text-xs font-semibold text-[var(--fg)]">
                      {isRtl ? "رقم الموبايل" : "Mobile Number"} <span className="text-rose-500">*</span>
                    </label>
                    <input id="checkout-customerPhone"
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
                      <label htmlFor="checkout-deliveryArea" className="block text-xs font-semibold text-[var(--fg)]">
                        {isRtl ? "المنطقة الجغرافية للتوصيل" : "Delivery Area"}{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <select id="checkout-deliveryArea"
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
                      <label htmlFor="checkout-deliveryAddress" className="block text-xs font-semibold text-[var(--fg)]">
                        {isRtl ? "العنوان التفصيلي" : "Detailed Address"}{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <input id="checkout-deliveryAddress"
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

                    {customer && (
                      <label className="flex items-center gap-2 text-xs text-[var(--fg-muted)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={saveAddress}
                          onChange={(e) => setSaveAddress(e.target.checked)}
                          className="rounded border-[var(--border)]"
                        />
                        <span>
                          {isRtl ? "حفظ هذا العنوان في حسابي" : "Save this address for later"}
                        </span>
                      </label>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="checkout-notes" className="block text-xs font-semibold text-[var(--fg)]">
                    {isRtl ? "ملاحظات إضافية (اختياري)" : "Additional Notes (Optional)"}
                  </label>
                  <textarea id="checkout-notes"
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

              {/* Step 3: Payment Method */}
              <div id="payment" className="scroll-mt-24 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
                <h2 className="text-base font-bold text-[var(--fg)]">
                  {isRtl ? "٣. طريقة الدفع" : "3. Payment Method"}
                </h2>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("COD")}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-start transition ${
                      paymentMethod === "COD"
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg)]"
                    }`}
                  >
                    <Banknote className="w-5 h-5 text-[var(--accent)] shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm font-bold text-[var(--fg)]">
                        {isRtl ? "الدفع عند الاستلام / بالفرع" : "Cash on Delivery / Pay at Branch"}
                      </div>
                      <div className="text-xs text-[var(--fg-muted)]">
                        {isRtl ? "ادفع نقداً عند الاستلام بدون رسوم إضافية." : "Pay in cash upon pickup or delivery."}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("PAYMOB_CARD")}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-start transition ${
                      paymentMethod === "PAYMOB_CARD"
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg)]"
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-[var(--accent)] shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm font-bold text-[var(--fg)]">
                        {isRtl ? "بطاقة بنكية عبر Paymob" : "Card via Paymob"}
                      </div>
                      <div className="text-xs text-[var(--fg-muted)]">
                        {isRtl
                          ? "فيزا / ماستركارد / ميزة — وضع تجريبي آمن (لا يتم خصم مبالغ)"
                          : "Visa / Mastercard / Meeza — interactive Sandbox demo"}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("APPLE_PAY")}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-start transition ${
                      paymentMethod === "APPLE_PAY"
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg)]"
                    }`}
                  >
                    <Smartphone className="w-5 h-5 text-[var(--accent)] shrink-0" />
                    <div className="flex-1">
                      <div className="text-sm font-bold text-[var(--fg)]">Apple Pay</div>
                      <div className="text-xs text-[var(--fg-muted)]">
                        {isRtl
                          ? "محاكاة تفاعلية لواجهة Apple Pay لتجربة الدفع كاملة"
                          : "Interactive Apple Pay sheet simulation"}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

                <button
                  type="submit"
                  disabled={submitting || placed}
                  className="hidden lg:flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 py-4 text-base font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-60 transition shadow-md"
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
                        {paymentMethod === "COD"
                          ? isRtl
                            ? "تأكيد الطلب"
                            : "Confirm Order"
                          : isRtl
                            ? "متابعة للدفع"
                            : "Proceed to Payment"}{" "}
                        ({formatCurrency(grandTotal, locale, storeConfig.currencyLabel)})
                      </span>
                    </>
                  )}
                </button>
            </form>
            )}

            {/* Summary & Coupon */}
            <aside className="lg:col-span-5">
              <div className="lg:sticky lg:top-24 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5">
                <h2 className="text-base font-bold text-[var(--fg)]">
                  {isRtl ? "ملخص الطلب" : "Order Summary"} ({items.length})
                </h2>

                <div className="space-y-3 max-h-72 overflow-y-auto pe-1">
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
                        {/* eslint-disable-next-line @next/next/no-img-element */}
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

                {/* Coupon Box */}
                <div className="space-y-2 border-t border-[var(--border)] pt-4">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--fg)]">
                    <Tag className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{isRtl ? "كود الخصم" : "Promo Code"}</span>
                  </label>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                      <div>
                        <span className="font-bold text-emerald-700 dark:text-emerald-300" dir="ltr">
                          {appliedCoupon.code}
                        </span>
                        <span className="block text-[11px] text-[var(--fg-muted)]">
                          {isRtl ? appliedCoupon.titleAr : appliedCoupon.titleEn}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponInput("");
                        }}
                        className="inline-flex items-center gap-1 text-rose-600 font-semibold"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{isRtl ? "إزالة" : "Remove"}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder={isRtl ? "مثال: RAWNAQ10" : "e.g. RAWNAQ10"}
                        dir="ltr"
                        className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] uppercase focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={couponLoading}
                        onClick={() => void applyCoupon()}
                        className="rounded-xl bg-[var(--fg)] px-4 py-2 text-xs font-bold text-[var(--bg)] hover:opacity-90 disabled:opacity-50"
                      >
                        {isRtl ? "تطبيق" : "Apply"}
                      </button>
                    </div>
                  )}
                  {couponError && <p className="text-[11px] text-rose-600">{couponError}</p>}
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    {isRtl
                      ? "كوبونات تجريبية: RAWNAQ10 أو SAVE150"
                      : "Demo codes: RAWNAQ10 or SAVE150"}
                  </p>
                </div>

                <div className="border-t border-[var(--border)] pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[var(--fg-muted)]">
                    <span>{t.subtotal}</span>
                    <span>{formatCurrency(subtotal, locale, storeConfig.currencyLabel)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                      <span>{isRtl ? "الخصم" : "Discount"}</span>
                      <span>-{formatCurrency(discountAmount, locale, storeConfig.currencyLabel)}</span>
                    </div>
                  )}
                  {orderType === "DELIVERY" && (
                    <div className="flex justify-between text-[var(--fg-muted)]">
                      <span>{t.deliveryFee}</span>
                      <span>{formatCurrency(deliveryFee, locale, storeConfig.currencyLabel)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-[var(--fg)] border-t border-[var(--border)] pt-3">
                    <span>{isRtl ? "الإجمالي النهائي" : "Total"}</span>
                    <span>{formatCurrency(grandTotal, locale, storeConfig.currencyLabel)}</span>
                  </div>
                </div>
                {customer && <button type="submit" form="checkout-form" disabled={submitting || placed} className="ui-button ui-primary w-full lg:hidden disabled:opacity-60">
                  {submitting ? (isRtl ? "جاري الطلب" : "Placing order") : (isRtl ? "متابعة الطلب" : "Continue order")} · {formatCurrency(grandTotal, locale, storeConfig.currencyLabel)}
                </button>}
              </div>
            </aside>
          </div>
        )}
      </main>

      <StoreFooter />
    </div>
  );
}
