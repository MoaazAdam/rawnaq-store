"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Sparkles } from "lucide-react";
import type { ProductDTO } from "@/lib/products";
import { DEPARTMENTS, type DepartmentKey } from "@/lib/constants";
import { DEPARTMENT_TRANSLATIONS, localizeProduct, translateCategory } from "@/lib/i18n";
import { useLocale } from "@/components/providers/AppProviders";
import { ProductCard } from "./ProductCard";

export function CatalogBrowser({
  initialProducts,
  lockedDepartment,
}: {
  initialProducts: ProductDTO[];
  lockedDepartment?: DepartmentKey;
}) {
  const { locale, isRtl, t } = useLocale();
  const searchParams = useSearchParams();
  const initialDept = lockedDepartment || searchParams.get("department") || "ALL";
  const initialQuery = searchParams.get("q") || "";

  const [department, setDepartment] = useState<string>(initialDept);
  const [categoryType, setCategoryType] = useState<string>("ALL");
  const [availability, setAvailability] = useState<"all" | "in_stock">("all");
  const [query, setQuery] = useState<string>(initialQuery);

  useEffect(() => {
    if (lockedDepartment) {
      setDepartment(lockedDepartment);
      return;
    }
    const paramDept = searchParams.get("department");
    if (paramDept) {
      setDepartment(paramDept);
      setCategoryType("ALL");
    }
  }, [searchParams, lockedDepartment]);

  useEffect(() => {
    const paramQ = searchParams.get("q");
    if (paramQ !== null) {
      setQuery(paramQ);
    }
  }, [searchParams]);

  // Extract category pills relevant to current department
  const availableCategories = useMemo(() => {
    const scoped =
      department === "ALL"
        ? initialProducts
        : initialProducts.filter((p) => p.department === department);
    return Array.from(new Set(scoped.map((p) => p.categoryType)));
  }, [initialProducts, department]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialProducts.filter((product) => {
      if (department !== "ALL" && product.department !== department) return false;
      if (categoryType !== "ALL" && product.categoryType !== categoryType) return false;
      if (availability === "in_stock" && !product.inStock) return false;
      if (q) {
        const localized = localizeProduct(product, locale);
        const hay = `${product.title} ${product.description} ${product.categoryType} ${localized.title} ${localized.description} ${localized.categoryType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialProducts, department, categoryType, availability, query, locale]);

  return (
    <section id="catalog" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.curatedCollection}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">
            {lockedDepartment
              ? DEPARTMENT_TRANSLATIONS[lockedDepartment]?.[locale]?.label || t.browseStoreProducts
              : t.browseStoreProducts}
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 sm:w-72">
            <label htmlFor="catalog-search" className="sr-only">
              {t.searchPlaceholder}
            </label>
            <Search
              className={`w-4 h-4 text-[var(--fg-muted)] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isRtl ? "right-3.5" : "left-3.5"
              }`}
            />
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className={`w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 ${
                isRtl ? "pr-10 pl-4" : "pl-10 pr-4"
              }`}
            />
          </div>

          <button
            type="button"
            aria-pressed={availability === "in_stock"}
            onClick={() =>
              setAvailability((prev) => (prev === "all" ? "in_stock" : "all"))
            }
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
              availability === "in_stock"
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{availability === "in_stock" ? t.inStockOnlyActive : t.inStockOnly}</span>
          </button>
        </div>
      </div>

      {/* Department Tabs (shown when browsing full catalog) */}
      {!lockedDepartment && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={department === "ALL"}
            onClick={() => {
              setDepartment("ALL");
              setCategoryType("ALL");
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              department === "ALL"
                ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                : "bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {t.all} ({initialProducts.length})
          </button>

          {DEPARTMENTS.map((dept) => {
            const count = initialProducts.filter((p) => p.department === dept.key).length;
            return (
              <button
                key={dept.key}
                type="button"
                aria-pressed={department === dept.key}
                onClick={() => {
                  setDepartment(dept.key);
                  setCategoryType("ALL");
                }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  department === dept.key
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm"
                    : "bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {DEPARTMENT_TRANSLATIONS[dept.key]?.[locale]?.label || dept.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Category Chips */}
      {availableCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--fg-muted)] me-1">{t.typeLabel}</span>
          <button
            type="button"
            aria-pressed={categoryType === "ALL"}
            onClick={() => setCategoryType("ALL")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              categoryType === "ALL"
                ? "bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40"
                : "bg-[var(--bg-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {t.allTypes}
          </button>
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={categoryType === cat}
              onClick={() => setCategoryType(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                categoryType === cat
                  ? "bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40"
                  : "bg-[var(--bg-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {translateCategory(cat, locale)}
            </button>
          ))}
        </div>
      )}

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] py-16 px-6 text-center space-y-3">
          <p className="text-lg font-bold text-[var(--fg)]">{t.noMatchingProducts}</p>
          <p className="text-sm text-[var(--fg-muted)]">
            {locale === "ar"
              ? "جرّب تغيير القسم أو مسح كلمة البحث لعرض جميع التشكيلات المتاحة."
              : "Try switching departments or clearing the search filter to see all available items."}
          </p>
          <button
            type="button"
            onClick={() => {
              if (!lockedDepartment) setDepartment("ALL");
              setCategoryType("ALL");
              setAvailability("all");
              setQuery("");
            }}
            className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            {t.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
          {filteredProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} priority={index < 4} />
          ))}
        </div>
      )}
    </section>
  );
}
