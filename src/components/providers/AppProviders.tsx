"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { PublicStoreConfig } from "@/lib/config";
import { ADMIN_LOCALE_COOKIE, LOCALE_COOKIE, UI_STRINGS, type Locale } from "@/lib/i18n";
import { localizePath } from "@/lib/seo";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { WishlistProvider } from "./WishlistProvider";

// ---------------- Locale Context (Storefront) ----------------
interface LocaleContextValue {
  locale: Locale;
  isRtl: boolean;
  setLocale: (next: Locale) => void;
  t: (typeof UI_STRINGS)[Locale];
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "ar",
  isRtl: true,
  setLocale: () => undefined,
  t: UI_STRINGS.ar,
});

export function useLocale() {
  return useContext(LocaleContext);
}

// ---------------- Admin Locale Context (Independent) ----------------
interface AdminLocaleContextValue {
  adminLocale: Locale;
  isAdminRtl: boolean;
  setAdminLocale: (next: Locale) => void;
}

const AdminLocaleContext = createContext<AdminLocaleContextValue>({
  adminLocale: "ar",
  isAdminRtl: true,
  setAdminLocale: () => undefined,
});

export function useAdminLocale() {
  return useContext(AdminLocaleContext);
}

// ---------------- Customer Google Auth Context ----------------
export interface CustomerProfile {
  userId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

interface CustomerAuthContextValue {
  customer: CustomerProfile | null;
  authLoading: boolean;
  googleClientId: string | null;
  googleConfigured: boolean;
  demoMode: boolean;
  signInWithGoogle: (returnTo?: string) => Promise<void>;
  signOutCustomer: () => Promise<void>;
  refreshCustomer: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue>({
  customer: null,
  authLoading: true,
  googleClientId: null,
  googleConfigured: false,
  demoMode: false,
  signInWithGoogle: async () => undefined,
  signOutCustomer: async () => undefined,
  refreshCustomer: async () => undefined,
});

export function useCustomerAuth() {
  return useContext(CustomerAuthContext);
}

// ---------------- Toast Context ----------------
interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error";
}

interface ToastContextValue {
  showToast: (message: string, type?: "success" | "error") => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => undefined,
});

export function useToast() {
  return useContext(ToastContext);
}

// ---------------- Cart Context ----------------
export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  image: string;
  price: number;
  selectedSize: string;
  selectedColor: string;
  selectedColorHex?: string;
  maxOrderQuantity?: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => { ok: boolean; error?: string };
  updateQuantity: (
    productId: string,
    selectedSize: string,
    selectedColor: string,
    nextQuantity: number
  ) => { ok: boolean; error?: string };
  removeItem: (productId: string, selectedSize: string, selectedColor: string) => void;
  clearCart: () => void;
  storeConfig: PublicStoreConfig;
}

const CART_STORAGE_KEY = "rawnaq_cart_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside AppProviders");
  }
  return ctx;
}

export function AppProviders({
  children,
  storeConfig,
  initialLocale = "ar",
  initialAdminLocale = "ar",
}: {
  children: React.ReactNode;
  storeConfig: PublicStoreConfig;
  initialLocale?: Locale;
  initialAdminLocale?: Locale;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [adminLocale, setAdminLocaleState] = useState<Locale>(initialAdminLocale);

  useEffect(() => {
    setLocaleState(initialLocale);
  }, [initialLocale]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  const refreshCustomer = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCustomer(data.customer || null);
        setGoogleClientId(data.googleClientId || null);
        setGoogleConfigured(Boolean(data.googleConfigured));
        setDemoMode(Boolean(data.demoMode));
      }
    } catch {
      // ignore
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCustomer();
  }, [refreshCustomer]);

  const signInWithGoogle = useCallback(
    async (returnTo?: string) => {
      const target = returnTo || pathname || "/";
      if (googleConfigured) {
        window.location.href = `/api/auth/google/start?returnTo=${encodeURIComponent(target)}`;
        return;
      }
      if (demoMode) {
        const res = await fetch("/api/auth/google/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          const data = await res.json();
          setCustomer(data.customer || null);
          router.refresh();
        }
      }
    },
    [demoMode, googleConfigured, pathname, router]
  );

  const signOutCustomer = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setCustomer(null);
    router.refresh();
  }, [router]);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      try {
        localStorage.setItem(LOCALE_COOKIE, next);
      } catch {
        // ignore storage errors
      }
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
      if (!pathname.startsWith("/admin")) {
        document.documentElement.lang = next;
        document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
        const targetPath = localizePath(pathname, next);
        const search = typeof window !== "undefined" ? window.location.search : "";
        if (targetPath !== pathname) {
          router.push(`${targetPath}${search}`);
          return;
        }
      }
      router.refresh();
    },
    [pathname, router]
  );

  const setAdminLocale = useCallback(
    (next: Locale) => {
      setAdminLocaleState(next);
      try {
        localStorage.setItem(ADMIN_LOCALE_COOKIE, next);
      } catch {
        // ignore storage errors
      }
      document.cookie = `${ADMIN_LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
      if (pathname.startsWith("/admin")) {
        document.documentElement.lang = next;
        document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      }
      router.refresh();
    },
    [pathname, router]
  );

  useEffect(() => {
    const active = isAdminRoute ? adminLocale : locale;
    document.documentElement.lang = active;
    document.documentElement.dir = active === "ar" ? "rtl" : "ltr";
  }, [isAdminRoute, adminLocale, locale]);

  // Hydrate cart from localStorage
  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(
            parsed.filter(
              (item) =>
                item &&
                typeof item.productId === "string" &&
                typeof item.quantity === "number" &&
                item.quantity >= 1
            )
          );
        }
      }
    } catch {
      // ignore corrupted cart
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const addItem = useCallback(
    (incoming: Omit<CartItem, "quantity">, qty = 1) => {
      const maxQty = incoming.maxOrderQuantity ?? storeConfig.maxItemQuantity;
      const safeQty = Math.max(1, Math.min(maxQty, Math.floor(qty)));
      let exceeded = false;

      setItems((prev) => {
        const idx = prev.findIndex(
          (item) =>
            item.productId === incoming.productId &&
            item.selectedSize === incoming.selectedSize &&
            item.selectedColor === incoming.selectedColor
        );
        if (idx === -1) {
          return [...prev, { ...incoming, maxOrderQuantity: maxQty, quantity: safeQty }];
        }
        const current = prev[idx];
        const effectiveMax = incoming.maxOrderQuantity ?? current.maxOrderQuantity ?? maxQty;
        const combined = current.quantity + safeQty;
        if (combined > effectiveMax) {
          exceeded = true;
          return prev;
        }
        const copy = [...prev];
        copy[idx] = { ...current, maxOrderQuantity: effectiveMax, quantity: combined };
        return copy;
      });

      if (exceeded) {
        const msg = `الحد الأقصى لهذا المنتج هو ${maxQty} قطع في الطلب الواحد`;
        showToast(msg, "error");
        return { ok: false, error: msg };
      }

      showToast("تمت إضافة المنتج إلى السلة بنجاح", "success");
      return { ok: true };
    },
    [showToast, storeConfig.maxItemQuantity]
  );

  const updateQuantity = useCallback(
    (productId: string, selectedSize: string, selectedColor: string, nextQuantity: number) => {
      if (nextQuantity < 1) {
        setItems((prev) =>
          prev.filter(
            (i) =>
              !(
                i.productId === productId &&
                i.selectedSize === selectedSize &&
                i.selectedColor === selectedColor
              )
          )
        );
        return { ok: true };
      }

      let exceededLimit: number | null = null;
      setItems((prev) =>
        prev.map((i) => {
          if (
            i.productId === productId &&
            i.selectedSize === selectedSize &&
            i.selectedColor === selectedColor
          ) {
            const maxQty = i.maxOrderQuantity ?? storeConfig.maxItemQuantity;
            if (nextQuantity > maxQty) {
              exceededLimit = maxQty;
              return i;
            }
            return { ...i, quantity: nextQuantity };
          }
          return i;
        })
      );

      if (exceededLimit !== null) {
        const msg = `الحد الأقصى لهذا المنتج هو ${exceededLimit} قطع`;
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
      return { ok: true };
    },
    [showToast, storeConfig.maxItemQuantity]
  );

  const removeItem = useCallback(
    (productId: string, selectedSize: string, selectedColor: string) => {
      setItems((prev) =>
        prev.filter(
          (i) =>
            !(
              i.productId === productId &&
              i.selectedSize === selectedSize &&
              i.selectedColor === selectedColor
            )
        )
      );
      showToast("تمت إزالة المنتج من السلة", "success");
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const localeValue = useMemo<LocaleContextValue>(
    () => ({
      locale,
      isRtl: locale === "ar",
      setLocale,
      t: UI_STRINGS[locale],
    }),
    [locale, setLocale]
  );

  const adminLocaleValue = useMemo<AdminLocaleContextValue>(
    () => ({
      adminLocale,
      isAdminRtl: adminLocale === "ar",
      setAdminLocale,
    }),
    [adminLocale, setAdminLocale]
  );

  const customerAuthValue = useMemo<CustomerAuthContextValue>(
    () => ({
      customer,
      authLoading,
      googleClientId,
      googleConfigured,
      demoMode,
      signInWithGoogle,
      signOutCustomer,
      refreshCustomer,
    }),
    [
      customer,
      authLoading,
      googleClientId,
      googleConfigured,
      demoMode,
      signInWithGoogle,
      signOutCustomer,
      refreshCustomer,
    ]
  );

  return (
    <LocaleContext.Provider value={localeValue}>
      <AdminLocaleContext.Provider value={adminLocaleValue}>
        <CustomerAuthContext.Provider value={customerAuthValue}>
          <ToastContext.Provider value={{ showToast }}>
        <CartContext.Provider
          value={{
            items,
            totalCount,
            subtotal,
            drawerOpen,
            setDrawerOpen,
            addItem,
            updateQuantity,
            removeItem,
            clearCart,
            storeConfig,
          }}
        >
          <WishlistProvider>{children}</WishlistProvider>

          {/* Toast Stack */}
          <div
            aria-live="polite"
            className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto pointer-events-none"
          >
            {toasts.map((toast) => (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md transition-all ${
                  toast.type === "error"
                    ? "bg-rose-950/95 border-rose-500/40 text-rose-100"
                    : "bg-[var(--bg-elevated)]/95 border-[var(--border)] text-[var(--fg)]"
                }`}
              >
                {toast.type === "error" ? (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                )}
                <span className="flex-1 leading-snug">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  className="opacity-60 hover:opacity-100"
                  aria-label="إغلاق التنبيه"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </CartContext.Provider>
      </ToastContext.Provider>
        </CustomerAuthContext.Provider>
      </AdminLocaleContext.Provider>
    </LocaleContext.Provider>
  );
}
