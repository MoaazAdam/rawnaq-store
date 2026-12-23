"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Mail,
  Lock,
  KeyRound,
  Loader2,
  ArrowRight,
  Eye,
  EyeOff,
  RotateCw,
  Globe,
} from "lucide-react";
import { useAdminLocale } from "@/components/providers/AppProviders";

const RESEND_COOLDOWN_SECONDS = 60;

interface AdminLoginFormProps {
  demoMode?: boolean;
  demoEmail?: string;
}

export function AdminLoginForm({
  demoMode = false,
  demoEmail = "demo-admin@rawnaq-store.com",
}: AdminLoginFormProps) {
  const router = useRouter();
  const { adminLocale, isAdminRtl, setAdminLocale } = useAdminLocale();
  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(
      () => setResendCooldown((c) => Math.max(0, c - 1)),
      1000
    );
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const requestOtp = async () => {
    const res = await fetch("/api/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "فشل التحقق من بيانات الدخول");
    }
    setDemoOtp(typeof data.demoOtp === "string" ? data.demoOtp : null);
    setInfo(data.message || "تم إرسال رمز التحقق إلى بريدك الإلكتروني");
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      await requestOtp();
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setError(null);
    setInfo(null);
    setResending(true);

    try {
      await requestOtp();
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر إعادة إرسال رمز التحقق");
    } finally {
      setResending(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "رمز التحقق غير صحيح");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("حدث خطأ أثناء التحقق من الرمز");
    } finally {
      setLoading(false);
    }
  };

  const mins = Math.floor(resendCooldown / 60);
  const secs = resendCooldown % 60;

  return (
    <div dir={isAdminRtl ? "rtl" : "ltr"} lang={adminLocale} className="admin-content min-h-screen flex flex-col items-center justify-center bg-[var(--bg)] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setAdminLocale(adminLocale === "ar" ? "en" : "ar")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
          >
            <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{isAdminRtl ? "EN" : "عربي"}</span>
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--fg)]">
            {isAdminRtl ? "رَونق — Rawnaq" : "Rawnaq — رَونق"}
          </h1>
          <p className="text-xs text-[var(--fg-muted)]">
            {isAdminRtl
              ? "بوابة الإدارة — دخول محمي بالتحقق الثنائي (Email 2FA)"
              : "Admin Portal — Protected by Two-Factor Authentication (Email 2FA)"}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 shadow-sm space-y-5">
          {demoMode && step === "credentials" && (
            <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3.5 text-xs space-y-2.5">
              <div className="font-bold text-[var(--fg)]">
                {isAdminRtl ? "وضع العرض التجريبي — اختر صلاحية الدخول:" : "Demo Showcase — Choose a Role Preset:"}
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEmail(demoEmail);
                    setPassword("DemoAdmin@2026!");
                  }}
                  className="w-full rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-bold text-[var(--accent-fg)] hover:opacity-90 transition"
                >
                  {isAdminRtl ? "مدير عام (Super Admin)" : "Super Admin (Full Access)"}
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("orders-admin@rawnaq-store.com");
                      setPassword("DemoAdmin@2026!");
                    }}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)] transition"
                  >
                    {isAdminRtl ? "مسؤول طلبات ومرتجعات" : "Order Manager"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("inventory-admin@rawnaq-store.com");
                      setPassword("DemoAdmin@2026!");
                    }}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)] transition"
                  >
                    {isAdminRtl ? "مسؤول مخزون ومنتجات" : "Inventory Manager"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {demoMode && step === "otp" && demoOtp && (
            <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3.5 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[var(--fg)]">
                  {isAdminRtl ? "رمز التحقق التجريبي (2FA):" : "Demo 2FA Code (OTP):"}
                </span>
                <span className="font-mono text-base font-extrabold tracking-widest text-[var(--accent)]" dir="ltr">
                  {demoOtp}
                </span>
              </div>
              <p className="text-[var(--fg-muted)]">
                {isAdminRtl
                  ? "في النسخة الفعلية يُرسل هذا الرمز عبر البريد الإلكتروني (SMTP)."
                  : "In production, this 6-digit code is delivered via SMTP email."}
              </p>
              <button
                type="button"
                onClick={() => setCode(demoOtp)}
                className="w-full rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
              >
                {isAdminRtl ? "إدخال الرمز تلقائياً" : "Auto-Fill OTP Code"}
              </button>
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {info && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-200">
              {info}
            </div>
          )}

          {step === "credentials" ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[var(--fg)]">
                  {isAdminRtl ? "البريد الإلكتروني المصرح به" : "Authorized Email"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--fg-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="demo-admin@rawnaq-store.com"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-10 pl-3.5 py-2.5 text-sm text-left text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[var(--fg)]">
                  {isAdminRtl ? "كلمة المرور" : "Password"}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--fg-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-10 pl-10 py-2.5 text-sm text-left text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    title={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-60 transition"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {isAdminRtl ? "جاري التحقق وإرسال الرمز..." : "Verifying & Generating OTP..."}
                    </span>
                  </>
                ) : (
                  <span>
                    {isAdminRtl ? "متابعة وإرسال رمز التحقق" : "Continue & Send OTP"}
                  </span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="text-xs text-[var(--fg-muted)] leading-relaxed">
                أدخل رمز التحقق المكون من 6 أرقام المرسل إلى{" "}
                <strong className="text-[var(--fg)]" dir="ltr">
                  {email}
                </strong>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[var(--fg)]">
                  رمز التحقق (6 أرقام)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[var(--fg-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    dir="ltr"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="123456"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-10 pl-3.5 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-60 transition"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isAdminRtl ? "جاري تأكيد الدخول..." : "Verifying OTP..."}</span>
                  </>
                ) : (
                  <span>{isAdminRtl ? "تأكيد الرمز والدخول" : "Verify & Sign In"}</span>
                )}
              </button>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={resendCooldown > 0 || resending}
                  onClick={handleResendOtp}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 disabled:cursor-not-allowed transition"
                >
                  {resending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>جاري إعادة إرسال الرمز...</span>
                    </>
                  ) : resendCooldown > 0 ? (
                    <span>
                      إعادة إرسال الرمز متاحة بعد{" "}
                      <span className="font-mono" dir="ltr">
                        {mins}:{secs.toString().padStart(2, "0")}
                      </span>
                    </span>
                  ) : (
                    <>
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>إعادة إرسال رمز جديد</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep("credentials");
                    setCode("");
                    setError(null);
                    setInfo(null);
                    setResendCooldown(0);
                  }}
                  className="w-full text-center text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  تغيير البريد أو كلمة المرور
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowRight className={`w-3.5 h-3.5 ${isAdminRtl ? "" : "rotate-180"}`} />
            <span>{isAdminRtl ? "العودة إلى المتجر" : "Back to Store"}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
