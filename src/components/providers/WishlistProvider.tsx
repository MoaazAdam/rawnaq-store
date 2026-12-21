"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useCustomerAuth, useLocale, useToast } from "@/components/providers/AppProviders";

const STORAGE_KEY = "rawnaq_wishlist_v1";

interface WishlistContextValue {
  productIds: string[];
  count: number;
  has: (productId: string) => boolean;
  toggle: (productId: string) => Promise<void>;
  loading: boolean;
}

const WishlistContext = createContext<WishlistContextValue>({
  productIds: [],
  count: 0,
  has: () => false,
  toggle: async () => undefined,
  loading: false,
});

export function useWishlist() {
  return useContext(WishlistContext);
}

function readLocalIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeLocalIds(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { customer, authLoading } = useCustomerAuth();
  const { showToast } = useToast();
  const { isRtl } = useLocale();
  const [productIds, setProductIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const mergedForUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    if (!customer) {
      mergedForUserRef.current = null;
      setProductIds(readLocalIds());
      return;
    }

    if (mergedForUserRef.current === customer.userId) return;
    mergedForUserRef.current = customer.userId;

    const localIds = readLocalIds();
    setLoading(true);
    fetch("/api/wishlist/merge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productIds: localIds }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.productIds)) {
          setProductIds(data.productIds);
          writeLocalIds([]);
        }
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [customer, authLoading]);

  const has = useCallback((productId: string) => productIds.includes(productId), [productIds]);

  const toggle = useCallback(
    async (productId: string) => {
      const exists = productIds.includes(productId);
      const next = exists
        ? productIds.filter((id) => id !== productId)
        : [productId, ...productIds];

      setProductIds(next);

      if (!customer) {
        writeLocalIds(next);
        showToast(
          exists
            ? isRtl ? "تمت الإزالة من المفضلة" : "Removed from wishlist"
            : isRtl ? "تمت الإضافة إلى المفضلة" : "Added to wishlist",
          "success"
        );
        return;
      }

      try {
        if (exists) {
          await fetch(`/api/wishlist?productId=${encodeURIComponent(productId)}`, {
            method: "DELETE",
          });
        } else {
          await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });
        }
        showToast(
          exists
            ? isRtl ? "تمت الإزالة من المفضلة" : "Removed from wishlist"
            : isRtl ? "تمت الإضافة إلى المفضلة" : "Added to wishlist",
          "success"
        );
      } catch {
        setProductIds(productIds);
      }
    },
    [customer, isRtl, productIds, showToast]
  );

  const value = useMemo(
    () => ({
      productIds,
      count: productIds.length,
      has,
      toggle,
      loading,
    }),
    [productIds, has, toggle, loading]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
