"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { ProductDTO } from "@/lib/products";
import { useWishlist } from "@/components/providers/WishlistProvider";
import { useLocale } from "@/components/providers/AppProviders";
import { localizePath } from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { ProductCard } from "@/components/store/ProductCard";

export default function WishlistPage() {
  const { productIds } = useWishlist();
  const { locale, isRtl } = useLocale();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/products")
      .then((res) => (res.ok ? res.json() : { products: [] }))
      .then((data) => {
        setProducts(Array.isArray(data.products) ? data.products : []);
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const wishedProducts = products.filter((p) => productIds.includes(p.id));

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2 text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">
              <Heart className="w-6 h-6 text-rose-500 fill-current" />
              <span>{isRtl ? "المفضلة" : "Wishlist"}</span>
            </h1>
            <p className="text-sm text-[var(--fg-muted)]">
              {isRtl
                ? "المنتجات التي قمت بحفظها للرجوع إليها في أي وقت."
                : "Products you've saved to revisit anytime."}
            </p>
          </div>
          <Link
            href={localizePath("/", locale)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] transition"
          >
            {isRtl ? "تصفح المنتجات" : "Browse Products"}
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] animate-pulse" />
            ))}
          </div>
        ) : wishedProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] py-16 px-6 text-center space-y-4">
            <ShoppingBag className="w-10 h-10 mx-auto text-[var(--fg-muted)]" />
            <p className="text-lg font-bold text-[var(--fg)]">
              {isRtl ? "قائمة المفضلة فارغة حالياً" : "Your wishlist is empty"}
            </p>
            <p className="text-sm text-[var(--fg-muted)]">
              {isRtl
                ? "اضغط على رمز القلب بجانب أي منتج لحفظه هنا."
                : "Tap the heart icon on any product to save it here."}
            </p>
            <Link
              href={localizePath("/", locale)}
              className="inline-flex rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--accent-fg)]"
            >
              {isRtl ? "ابدأ التسوق" : "Start Shopping"}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {wishedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
