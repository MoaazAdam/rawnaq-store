"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Power,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import type { ProductDTO } from "@/lib/products";
import { CATEGORY_SUGGESTIONS, DEPARTMENTS } from "@/lib/constants";
import { DEPARTMENT_TRANSLATIONS, getCurrencyLabel } from "@/lib/i18n";
import { useAdminLocale, useCart, useToast } from "@/components/providers/AppProviders";
import { ProductFormModal } from "./ProductFormModal";

export function ProductsManager({ initialProducts }: { initialProducts: ProductDTO[] }) {
  const { storeConfig } = useCart();
  const { adminLocale, isAdminRtl } = useAdminLocale();
  const { showToast } = useToast();

  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("ALL");
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ProductDTO | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const recentCategoriesByDepartment = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const dept of DEPARTMENTS) {
      const seen: string[] = [];
      for (const p of products) {
        if (p.department !== dept.key) continue;
        const cat = p.categoryType.trim();
        if (cat && !seen.includes(cat)) {
          seen.push(cat);
          if (seen.length >= 5) break;
        }
      }
      // Fall back to starter suggestions if fewer than 5 exist yet; newest is already first (products sorted desc)
      for (const sug of CATEGORY_SUGGESTIONS[dept.key] || []) {
        if (seen.length >= 5) break;
        if (!seen.includes(sug)) seen.push(sug);
      }
      map[dept.key] = seen;
    }
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (department !== "ALL" && p.department !== department) return false;
      if (q) {
        const hay = `${p.title} ${p.categoryType} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, department]);

  const handleToggleStock = async (product: ProductDTO) => {
    setBusyId(product.id);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inStock: !product.inStock }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذر تحديث الحالة", "error");
        return;
      }
      setProducts((prev) => prev.map((p) => (p.id === product.id ? data.product : p)));
      showToast(
        data.product.inStock ? "تم تفعيل المنتج (متوفر)" : "تم إيقاف المنتج (غير متوفر)",
        "success"
      );
    } catch {
      showToast("حدث خطأ أثناء التحديث", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleHardDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    try {
      const res = await fetch(`/api/admin/products/${confirmDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "فشل حذف المنتج", "error");
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== confirmDelete.id));
      showToast("تم حذف المنتج وجميع صوره نهائياً من النظام", "success");
      setConfirmDelete(null);
    } catch {
      showToast("حدث خطأ أثناء الحذف", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--fg)]">
            {isAdminRtl ? "إدارة المنتجات" : "Product Management"}
          </h1>
          <p className="text-sm text-[var(--fg-muted)] mt-0.5">
            {isAdminRtl
              ? "إضافة أو تعديل الأصناف، تبديل التوافر بنقرة واحدة، أو حذف المنتجات نهائياً."
              : "Add or edit products, toggle availability in one click, or permanently delete items."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdminRtl ? "إضافة منتج جديد" : "Add New Product"}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className={`w-4 h-4 text-[var(--fg-muted)] absolute top-1/2 -translate-y-1/2 ${
              isAdminRtl ? "right-3.5" : "left-3.5"
            }`}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAdminRtl ? "بحث باسم المنتج أو النوع..." : "Search by product name or category..."
            }
            className={`w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] py-2.5 text-sm text-[var(--fg)] ${
              isAdminRtl ? "pr-10 pl-4" : "pl-10 pr-4"
            }`}
          />
        </div>
        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm text-[var(--fg)]"
        >
          <option value="ALL">
            {isAdminRtl ? "كل الأقسام" : "All Departments"} ({products.length})
          </option>
          {DEPARTMENTS.map((d) => (
            <option key={d.key} value={d.key}>
              {DEPARTMENT_TRANSLATIONS[d.key]?.[adminLocale]?.label || d.label}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table / Cards */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className={`w-full text-sm ${isAdminRtl ? "text-right" : "text-left"}`}>
            <thead className="border-b border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--fg-muted)]">
              <tr>
                <th className="p-4">{isAdminRtl ? "المنتج" : "Product"}</th>
                <th className="p-4">{isAdminRtl ? "القسم / النوع" : "Department / Type"}</th>
                <th className="p-4">{isAdminRtl ? "السعر" : "Price"}</th>
                <th className="p-4">{isAdminRtl ? "المقاسات" : "Sizes"}</th>
                <th className="p-4">{isAdminRtl ? "التوافر" : "Status"}</th>
                <th className={`p-4 ${isAdminRtl ? "text-left" : "text-right"}`}>
                  {isAdminRtl ? "الإجراءات" : "Actions"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[var(--fg-muted)]">
                    {isAdminRtl ? "لا توجد منتجات مطابقة." : "No matching products found."}
                  </td>
                </tr>
              ) : (
                filtered.map((product) => (
                  <tr key={product.id} className="hover:bg-[var(--bg)]/60 transition">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images[0]?.url || "/api/media/seed/placeholder.jpg"}
                          alt={product.title}
                          className="h-12 w-12 rounded-xl object-cover bg-[var(--bg-subtle)] shrink-0"
                        />
                        <div>
                          <div className="font-bold text-[var(--fg)] flex items-center gap-2">
                            <span>{product.title}</span>
                            {product.isDemo && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                {isAdminRtl ? "تجريبي" : "Demo"}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--fg-muted)]">
                            {product.images.length} {isAdminRtl ? "صور" : "images"} •{" "}
                            {product.colors.length} {isAdminRtl ? "ألوان" : "colors"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="p-4 text-xs">
                      <div className="font-semibold text-[var(--fg)]">
                        {DEPARTMENT_TRANSLATIONS[product.department]?.[adminLocale]?.label ||
                          product.department}
                      </div>
                      <div className="text-[var(--fg-muted)]">{product.categoryType}</div>
                    </td>

                    <td className="p-4 font-bold text-[var(--fg)]">
                      {product.price.toLocaleString(isAdminRtl ? "ar-EG" : "en-US")}{" "}
                      {getCurrencyLabel(adminLocale, storeConfig.currencyLabel)}
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-1 max-w-44">
                        {product.sizes.map((s) => (
                          <span
                            key={s}
                            className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="p-4">
                      <button
                        type="button"
                        disabled={busyId === product.id}
                        onClick={() => handleToggleStock(product)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                          product.inStock
                            ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>
                          {product.inStock
                            ? isAdminRtl ? "متوفر" : "In Stock"
                            : isAdminRtl ? "غير متوفر" : "Out of Stock"}
                        </span>
                      </button>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setModalOpen(true);
                          }}
                          className="rounded-lg border border-[var(--border)] p-2 text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
                          title={isAdminRtl ? "تعديل" : "Edit"}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(product)}
                          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
                          title={isAdminRtl ? "حذف نهائي" : "Permanent Delete"}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <ProductFormModal
          initialProduct={editingProduct}
          recentCategoriesByDepartment={recentCategoriesByDepartment}
          onClose={() => setModalOpen(false)}
          onSaved={(saved, isEdit) => {
            if (isEdit) {
              setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
            } else {
              setProducts((prev) => [saved, ...prev]);
            }
            setModalOpen(false);
          }}
        />
      )}

      {/* Hard Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-extrabold">
                {isAdminRtl ? "تأكيد الحذف النهائي" : "Confirm Permanent Delete"}
              </h3>
            </div>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
              {isAdminRtl ? (
                <>
                  هل أنت متأكد من حذف المنتج{" "}
                  <strong className="text-[var(--fg)]">&quot;{confirmDelete.title}&quot;</strong> نهائياً؟
                  سيتم مسح المنتج وجميع ملفات صوره من الخادم ولا يمكن التراجع عن هذا الإجراء.
                </>
              ) : (
                <>
                  Are you sure you want to permanently delete{" "}
                  <strong className="text-[var(--fg)]">&quot;{confirmDelete.title}&quot;</strong>?
                  The product and all its images will be removed from storage and cannot be recovered.
                </>
              )}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold"
              >
                {isAdminRtl ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={busyId === confirmDelete.id}
                onClick={handleHardDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busyId === confirmDelete.id && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isAdminRtl ? "حذف نهائي" : "Delete Forever"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
