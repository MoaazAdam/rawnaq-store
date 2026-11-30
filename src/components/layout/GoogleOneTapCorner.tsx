"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { useCustomerAuth, useLocale } from "@/components/providers/AppProviders";

export function GoogleLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

const DISMISS_KEY = "rawnaq_onetap_dismissed";

export function GoogleOneTapCorner() {
  const pathname = usePathname();
  const { customer, authLoading, googleConfigured, demoMode, signInWithGoogle } =
    useCustomerAuth();
  const { isRtl } = useLocale();
  const [dismissed, setDismissed] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  if (pathname.startsWith("/admin")) return null;
  if (authLoading || customer || dismissed) return null;
  if (!googleConfigured && !demoMode) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await signInWithGoogle(pathname);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed top-20 left-4 z-40 w-72 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md p-3.5 shadow-xl space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-200"
      role="dialog"
      aria-label={isRtl ? "تسجيل الدخول بحساب جوجل" : "Sign in with Google"}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-white">
            <GoogleLogo className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-[var(--fg)]">
            {isRtl ? "الدخول بحساب جوجل" : "Sign in with Google"}
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={isRtl ? "إغلاق" : "Dismiss"}
          className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)] transition"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">
        {isRtl
          ? "سجّل الدخول بضغطة واحدة لحفظ طلباتك ومتابعتها تلقائياً بدون أرقام مرجعية."
          : "Sign in with one click to save and track all your orders in your account."}
      </p>

      <button
        type="button"
        disabled={busy}
        onClick={handleSignIn}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 transition shadow-2xs"
      >
        <GoogleLogo className="w-3.5 h-3.5" />
        <span>
          {busy
            ? isRtl ? "جاري الدخول..." : "Signing in..."
            : isRtl ? "المتابعة بحساب Google" : "Continue with Google"}
        </span>
      </button>
    </div>
  );
}
