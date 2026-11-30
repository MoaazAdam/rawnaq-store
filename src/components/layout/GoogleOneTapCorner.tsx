"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useCustomerAuth, useLocale } from "@/components/providers/AppProviders";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          prompt: () => void;
        };
      };
    };
  }
}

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
  const router = useRouter();
  const {
    customer,
    authLoading,
    googleClientId,
    demoMode,
    signInWithGoogle,
    refreshCustomer,
  } = useCustomerAuth();
  const { isRtl } = useLocale();
  const [dismissed, setDismissed] = useState(true);
  const [busy, setBusy] = useState(false);
  const gsiInitialized = useRef(false);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  // Official Google Identity Services (Google One Tap) when GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    if (authLoading || customer || !googleClientId || gsiInitialized.current) return;

    const initGsi = () => {
      if (!window.google?.accounts?.id || gsiInitialized.current) return;
      gsiInitialized.current = true;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        auto_select: false,
        cancel_on_tap_outside: true,
        callback: async (response) => {
          if (!response.credential) return;
          const res = await fetch("/api/auth/google/onetap", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: response.credential }),
          });
          if (res.ok) {
            await refreshCustomer();
            router.refresh();
          }
        },
      });
      window.google.accounts.id.prompt();
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const scriptId = "google-gsi-client";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = initGsi;
      document.head.appendChild(script);
    }
  }, [pathname, authLoading, customer, googleClientId, refreshCustomer, router]);

  if (pathname.startsWith("/admin")) return null;
  if (authLoading || customer) return null;

  // When GOOGLE_CLIENT_ID is set, Google's official One Tap UI handles the corner popup natively
  if (googleClientId) return null;

  // Fallback Demo One-Tap card only when GOOGLE_CLIENT_ID is not yet configured
  if (!demoMode || dismissed) return null;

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
      className="fixed top-20 left-4 z-40 w-72 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md p-3.5 shadow-xl space-y-2.5"
      role="dialog"
      aria-label={isRtl ? "تسجيل الدخول بحساب جوجل" : "Sign in with Google"}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-white">
            <GoogleLogo className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-[var(--fg)]">
            {isRtl ? "الدخول بحساب جوجل (تجريبي)" : "Google Sign-In (Demo)"}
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
          ? "سجّل الدخول بضغطة واحدة لحفظ طلباتك ومتابعتها تلقائياً."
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
