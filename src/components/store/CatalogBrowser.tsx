"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { OverlayDialog } from "@/components/ui/OverlayDialog";
import { storefrontCopy } from "./storefront-copy";
import type { ProductDTO } from "@/lib/products";
import { getDiscountPercent } from "@/lib/inventory";
import { DEPARTMENTS, type DepartmentKey } from "@/lib/constants";
import { DEPARTMENT_TRANSLATIONS, localizeProduct, translateCategory } from "@/lib/i18n";
import { useLocale } from "@/components/providers/AppProviders";
import { ProductCard } from "./ProductCard";

type SortKey = "newest" | "best_selling" | "price_asc" | "price_desc" | "biggest_discount";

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

  const priceBounds = useMemo(() => {
    if (initialProducts.length === 0) return { min: 0, max: 3000 };
    const prices = initialProducts.map((p) => p.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  }, [initialProducts]);

  const [department, setDepartment] = useState<string>(initialDept);
  const [categoryType, setCategoryType] = useState<string>("ALL");
  const [availability, setAvailability] = useState<"all" | "in_stock">("all");
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [query, setQuery] = useState<string>(initialQuery);
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  const availableCategories = useMemo(() => {
    const scoped =
      department === "ALL"
        ? initialProducts
        : initialProducts.filter((p) => p.department === department);
    return Array.from(new Set(scoped.map((p) => p.categoryType)));
  }, [initialProducts, department]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;

    const list = initialProducts.filter((product) => {
      if (department !== "ALL" && product.department !== department) return false;
      if (categoryType !== "ALL" && product.categoryType !== categoryType) return false;
      if (availability === "in_stock" && !product.inStock) return false;
      if (onSaleOnly && getDiscountPercent(product.price, product.compareAtPrice) <= 0) return false;
      if (minP !== null && Number.isFinite(minP) && product.price < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && product.price > maxP) return false;
      if (q) {
        const localized = localizeProduct(product, locale);
        const hay = `${product.title} ${product.description} ${product.categoryType} ${localized.title} ${localized.description} ${localized.categoryType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "best_selling":
        sorted.sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0));
        break;
      case "price_asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "biggest_discount":
        sorted.sort(
          (a, b) =>
            getDiscountPercent(b.price, b.compareAtPrice) -
            getDiscountPercent(a.price, a.compareAtPrice)
        );
        break;
      case "newest":
      default:
        sorted.sort((a, b) => Number(b.inStock) - Number(a.inStock));
        break;
    }
    return sorted;
  }, [initialProducts, department, categoryType, availability, onSaleOnly, minPrice, maxPrice, query, sortBy, locale]);

  const c = storefrontCopy(locale);
  const invalidRange = Boolean(minPrice && maxPrice && Number(minPrice) > Number(maxPrice));
  const reset = () => {
    if (!lockedDepartment) setDepartment("ALL");
    setCategoryType("ALL"); setAvailability("all"); setOnSaleOnly(false);
    setMinPrice(""); setMaxPrice(""); setSortBy("newest"); setQuery("");
  };
  const active = [
    ...(!lockedDepartment && department !== "ALL" ? [{ label: DEPARTMENT_TRANSLATIONS[department as DepartmentKey]?.[locale]?.label || department, remove: () => { setDepartment("ALL"); setCategoryType("ALL"); } }] : []),
    ...(categoryType !== "ALL" ? [{ label: translateCategory(categoryType, locale), remove: () => setCategoryType("ALL") }] : []),
    ...(availability !== "all" ? [{ label: t.inStockOnly, remove: () => setAvailability("all") }] : []),
    ...(onSaleOnly ? [{ label: isRtl ? "عروض فقط" : "On sale", remove: () => setOnSaleOnly(false) }] : []),
    ...(minPrice ? [{ label: `${c.minPrice} ${minPrice}`, remove: () => setMinPrice("") }] : []),
    ...(maxPrice ? [{ label: `${c.maxPrice} ${maxPrice}`, remove: () => setMaxPrice("") }] : []),
  ];
  const filterControls = (prefix: string) => <div className="space-y-5">
    {!lockedDepartment && <div>
      <label className="mb-2 block text-sm font-semibold" htmlFor={prefix + "-department"}>{c.departments}</label>
      <select id={prefix + "-department"} className="ui-field" value={department} onChange={e => { setDepartment(e.target.value); setCategoryType("ALL"); }}>
        <option value="ALL">{t.all}</option>
        {DEPARTMENTS.map(d => <option key={d.key} value={d.key}>{DEPARTMENT_TRANSLATIONS[d.key]?.[locale]?.label || d.label}</option>)}
      </select>
    </div>}
    {availableCategories.length > 0 && <div>
      <label className="mb-2 block text-sm font-semibold" htmlFor={prefix + "-category"}>{t.typeLabel}</label>
      <select id={prefix + "-category"} className="ui-field" value={categoryType} onChange={e => setCategoryType(e.target.value)}>
        <option value="ALL">{t.allTypes}</option>
        {availableCategories.map(cat => <option key={cat} value={cat}>{translateCategory(cat, locale)}</option>)}
      </select>
    </div>}
    <fieldset className="space-y-3 border-y border-[var(--border)] py-4">
      <legend className="sr-only">{c.filters}</legend>
      <label className="flex min-h-8 items-center gap-3 text-sm"><input type="checkbox" className="accent-[var(--accent)]" checked={availability === "in_stock"} onChange={e => setAvailability(e.target.checked ? "in_stock" : "all")} />{t.inStockOnly}</label>
      <label className="flex min-h-8 items-center gap-3 text-sm"><input type="checkbox" className="accent-[var(--accent)]" checked={onSaleOnly} onChange={e => setOnSaleOnly(e.target.checked)} />{isRtl ? "عروض فقط" : "On sale only"}</label>
    </fieldset>
    <div className="space-y-3">
      <label className="block text-sm font-semibold">{isRtl ? "نطاق السعر" : "Price range"}</label>
      <div><label htmlFor={prefix + "-min"} className="mb-1 block text-xs text-[var(--fg-muted)]">{c.minPrice}</label>
        <input id={prefix + "-min"} type="number" min={0} placeholder={String(priceBounds.min)} value={minPrice} onChange={e => setMinPrice(e.target.value)} className="ui-field" aria-invalid={invalidRange} /></div>
      <div><label htmlFor={prefix + "-max"} className="mb-1 block text-xs text-[var(--fg-muted)]">{c.maxPrice}</label>
        <input id={prefix + "-max"} type="number" min={0} placeholder={String(priceBounds.max)} value={maxPrice} onChange={e => setMaxPrice(e.target.value)} className="ui-field" aria-invalid={invalidRange} /></div>
      {invalidRange && <p role="alert" className="text-sm text-[var(--danger)]">{c.invalidRange}</p>}
    </div>
    <button type="button" onClick={reset} className="ui-button ui-secondary w-full">{c.clear}</button>
  </div>;
  return (
    <section id="catalog" className="page-wrap section-space">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-3xl sm:text-4xl">{lockedDepartment ? (isRtl ? "المنتجات" : "Products") : t.browseStoreProducts}</h2>
        <div className="relative w-full sm:w-72">
          <label htmlFor="catalog-search" className="sr-only">{t.searchPlaceholder}</label>
          <Search size={18} className="pointer-events-none absolute start-3 top-3.5 text-[var(--fg-muted)]" />
          <input id="catalog-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t.searchPlaceholder} className="ui-field ps-10" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <h3 className="mb-4 text-xl">{c.filters}</h3>
          {filterControls("rail")}
        </aside>
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-y border-[var(--border)] py-3">
            <p aria-live="polite" className="text-sm text-[var(--fg-muted)]"><bdi>{filteredProducts.length}</bdi> {c.results}</p>
            <button type="button" onClick={() => setFiltersOpen(true)} className="ui-button ui-secondary lg:hidden"><SlidersHorizontal size={16} />{c.filters}</button>
            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort" className="text-sm text-[var(--fg-muted)]">{isRtl ? "ترتيب حسب" : "Sort by"}</label>
              <select id="catalog-sort" value={sortBy} onChange={e => setSortBy(e.target.value as SortKey)} className="ui-field w-auto text-sm">
                <option value="newest">{isRtl ? "الأحدث" : "Newest"}</option>
                <option value="best_selling">{isRtl ? "الأكثر مبيعاً" : "Best selling"}</option>
                <option value="price_asc">{isRtl ? "الأقل سعراً" : "Price: low to high"}</option>
                <option value="price_desc">{isRtl ? "الأعلى سعراً" : "Price: high to low"}</option>
                <option value="biggest_discount">{isRtl ? "الأعلى خصماً" : "Biggest discount"}</option>
              </select>
            </div>
          </div>
          {active.length > 0 && <div className="mb-5 flex flex-wrap gap-2">
            {active.map(a => <button type="button" key={a.label} onClick={a.remove} className="ui-button ui-secondary min-h-9 px-3 py-1">{a.label}<X size={14} /></button>)}
            <button type="button" onClick={reset} className="ui-button text-[var(--accent)]">{c.clear}</button>
          </div>}
          {filteredProducts.length === 0 ? <div className="ui-panel space-y-3 p-8 text-center">
            <h3 className="text-xl">{t.noMatchingProducts}</h3>
            <button type="button" className="ui-button ui-primary" onClick={reset}>{t.resetFilters}</button>
          </div> : <div className="product-grid">
            {filteredProducts.map((product, index) => <ProductCard key={product.id} product={product} priority={index < 4} />)}
          </div>}
        </div>
      </div>
      <OverlayDialog open={filtersOpen} onClose={() => setFiltersOpen(false)} title={c.filters} closeLabel={c.close} side="start">
        <div className="flex-1 p-4">{filterControls("sheet")}</div>
        <div className="border-t border-[var(--border)] p-4"><button type="button" className="ui-button ui-primary w-full" onClick={() => setFiltersOpen(false)}>{c.showResults}</button></div>
      </OverlayDialog>
    </section>
  );
}
