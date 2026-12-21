"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CreditCard, ShieldCheck, CheckCircle2, XCircle, Smartphone } from "lucide-react";
import { useLocale, useToast } from "@/components/providers/AppProviders";
import { formatCurrency } from "@/lib/i18n";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";

export default function SandboxPaymentPage({
  params,
}: {
  params: Promise<{ referenceCode: string }>;
}) {
  const { referenceCode } = use(params);
  const decodedRef = decodeURIComponent(referenceCode);
  const router = useRouter();
  const { locale, isRtl } = useLocale();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [orderInfo, setOrderInfo] = useState<{
    referenceCode: string;
    totalAmount: number;
    paymentMethod: string;
    paymentStatus: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/orders/my", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data) => {
        const list = (data.orders || []) as Array<{
          referenceCode: string;
          totalAmount: number;
          paymentMethod: string;
          paymentStatus: string;
        }>;
        const found = list.find(
          (o) => o.referenceCode.toUpperCase() === decodedRef.toUpperCase()
        );
        if (found) setOrderInfo(found);
      })
      .catch(() => undefined);
  }, [decodedRef]);

  async function completeSandbox(outcome: "PAID" | "FAILED") {
    setSubmitting(true);
    try {
      const res = await fetch("/api/payments/sandbox/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referenceCode: decodedRef, outcome }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || (isRtl ? "تعذر تنفيذ العملية" : "Action failed"), "error");
        return;
      }
      if (outcome === "PAID") {
        showToast(
          isRtl ? "تم تأكيد الدفع التجريبي بنجاح!" : "Demo payment confirmed!",
          "success"
        );
        router.push("/orders?paid=1");
      } else {
        showToast(
          isRtl ? "تمت محاكاة فشل الدفع وإعادة المخزون." : "Payment failure simulated.",
          "error"
        );
        router.push("/orders?paid=0");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const isApplePay = orderInfo?.paymentMethod === "APPLE_PAY";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1 mx-auto w-full max-w-xl px-4 py-12 space-y-6">
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-center gap-3 text-sm text-amber-800 dark:text-amber-200">
          <ShieldCheck className="w-5 h-5 shrink-0" />
          <span className="font-semibold">
            {isRtl
              ? "وضع دفع تجريبي — لن يتم خصم أي مبلغ حقيقي"
              : "Demo Payment Mode — No real money is charged"}
          </span>
        </div>

        <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)]">
                {isApplePay ? <Smartphone className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-[var(--fg)]">
                  {isApplePay
                    ? "Apple Pay (Sandbox)"
                    : isRtl
                      ? "الدفع بالبطاقة عبر Paymob (تجريبي)"
                      : "Paymob Card Checkout (Sandbox)"}
                </h1>
                <p className="text-xs text-[var(--fg-muted)]" dir="ltr">
                  {decodedRef}
                </p>
              </div>
            </div>
            {orderInfo && (
              <div className="text-end">
                <span className="block text-[11px] text-[var(--fg-muted)]">
                  {isRtl ? "الإجمالي" : "Total"}
                </span>
                <span className="text-lg font-extrabold text-[var(--fg)]">
                  {formatCurrency(orderInfo.totalAmount, locale)}
                </span>
              </div>
            )}
          </div>

          {isApplePay ? (
            <div className="rounded-2xl border border-black/15 bg-zinc-950 p-6 text-white space-y-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Apple Pay Sheet Simulation</span>
                <span>Rawnaq Demo</span>
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {isRtl
                  ? "محاكاة تفاعلية لواجهة Apple Pay لتجربة خطوات الدفع كاملة من أي جهاز."
                  : "Interactive Apple Pay sheet simulation so buyers can test the full checkout flow from any device."}
              </p>
              <div className="rounded-xl bg-white/10 p-3 text-xs flex items-center justify-between">
                <span>Demo Card •••• 4242</span>
                <span className="font-bold">
                  {orderInfo ? formatCurrency(orderInfo.totalAmount, locale) : "—"}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 space-y-3 text-xs text-[var(--fg-muted)]">
              <p className="font-bold text-[var(--fg)]">
                {isRtl ? "بيانات بطاقة تجريبية (للعرض فقط)" : "Test Card Details (Display Only)"}
              </p>
              <div className="grid grid-cols-2 gap-3" dir="ltr">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[var(--fg)]">
                  5123 4567 8901 2346
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[var(--fg)]">
                  12/29 • CVV 123
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void completeSandbox("PAID")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-emerald-700 transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isRtl ? "محاكاة دفع ناجح" : "Simulate Success"}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void completeSandbox("FAILED")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-5 py-3.5 text-sm font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              <span>{isRtl ? "محاكاة فشل الدفع" : "Simulate Failure"}</span>
            </button>
          </div>

          <div className="text-center pt-1">
            <Link href="/orders" className="text-xs text-[var(--fg-muted)] hover:text-[var(--accent)]">
              {isRtl ? "العودة إلى طلباتي" : "Back to My Orders"}
            </Link>
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
