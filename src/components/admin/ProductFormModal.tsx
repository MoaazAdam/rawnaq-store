"use client";

import { OverlayDialog } from "@/components/ui/OverlayDialog";

import { useState } from "react";
import {
  X,
  Upload,
  Plus,
  Trash2,
  Loader2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import type { ProductDTO, ColorSwatch } from "@/lib/products";
import { toEnglishSlugBase } from "@/lib/slug";
import {
  CATEGORY_SUGGESTIONS,
  DEPARTMENTS,
  SIZING_SYSTEMS,
  type DepartmentKey,
  type SizingTypeKey,
} from "@/lib/constants";
import { useAdminLocale, useToast } from "@/components/providers/AppProviders";
import { DEPARTMENT_TRANSLATIONS } from "@/lib/i18n";
import { ColorSwatchPicker } from "./ColorSwatchPicker";

interface ProductFormModalProps {
  initialProduct: ProductDTO | null;
  recentCategoriesByDepartment: Record<string, string[]>;
  onClose: () => void;
  onSaved: (product: ProductDTO, isEdit: boolean) => void;
}

export function ProductFormModal({
  initialProduct,
  recentCategoriesByDepartment,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const { showToast } = useToast();
  const { adminLocale, isAdminRtl } = useAdminLocale();
  const isEdit = Boolean(initialProduct);

  const [title, setTitle] = useState(initialProduct?.title || "");
  const [description, setDescription] = useState(initialProduct?.description || "");
  const [price, setPrice] = useState(initialProduct ? String(initialProduct.price) : "");
  const [compareAtPrice, setCompareAtPrice] = useState(
    initialProduct?.compareAtPrice ? String(initialProduct.compareAtPrice) : ""
  );
  const [department, setDepartment] = useState<DepartmentKey>(
    (initialProduct?.department as DepartmentKey) || "MEN"
  );
  const [categoryType, setCategoryType] = useState(initialProduct?.categoryType || "");
  const [inStock, setInStock] = useState(initialProduct ? initialProduct.inStock : true);
  const [maxOrderQuantity, setMaxOrderQuantity] = useState(
    initialProduct ? String(initialProduct.maxOrderQuantity) : "5"
  );
  const [sizingType, setSizingType] = useState<SizingTypeKey>(
    (initialProduct?.sizingType as SizingTypeKey) || "LETTERS"
  );
  const [sizes, setSizes] = useState<string[]>(
    initialProduct?.sizes || ["M", "L", "XL"]
  );
  const [perSizePricing, setPerSizePricing] = useState<boolean>(
    Boolean(initialProduct && Object.keys(initialProduct.sizePrices || {}).length > 0)
  );
  const [sizePrices, setSizePrices] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    if (initialProduct?.sizePrices) {
      for (const [k, v] of Object.entries(initialProduct.sizePrices)) {
        map[k] = String(v);
      }
    }
    return map;
  });
  const [customSizeInput, setCustomSizeInput] = useState("");

  const [images, setImages] = useState<Array<{ url: string; alt: string; color: string; colorHex: string }>>(() => {
    if (!initialProduct) return [];
    const fallbackSingleColor =
      initialProduct.images.length === 1 &&
      initialProduct.colors.length === 1 &&
      !initialProduct.colors[0].imageUrl
        ? initialProduct.colors[0]
        : null;
    return initialProduct.images.map((i) => {
      const matched = initialProduct.colors.find((c) => c.imageUrl === i.url);
      return {
        url: i.url,
        alt: i.alt,
        color: matched?.name || fallbackSingleColor?.name || "",
        colorHex: matched?.hex || fallbackSingleColor?.hex || "",
      };
    });
  });
  const [standaloneColors, setStandaloneColors] = useState<Array<{ name: string; hex: string }>>(() => {
    if (!initialProduct) return [];
    const linkedImageUrls = new Set(initialProduct.images.map((i) => i.url));
    const singleFallback =
      initialProduct.images.length === 1 &&
      initialProduct.colors.length === 1 &&
      !initialProduct.colors[0].imageUrl;
    if (singleFallback) return [];
    return initialProduct.colors
      .filter((c) => !c.imageUrl || !linkedImageUrls.has(c.imageUrl))
      .map((c) => ({ name: c.name, hex: c.hex || "" }));
  });
  const [newColorName, setNewColorName] = useState("");
  const [newColorHex, setNewColorHex] = useState("");
  const [bulkStockQty, setBulkStockQty] = useState("10");
  const [variantStockMap, setVariantStockMap] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    if (initialProduct?.variants) {
      for (const v of initialProduct.variants) {
        map[`${v.size}::${v.color}`] = v.stockQuantity;
      }
    }
    return map;
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSizingDef =
    SIZING_SYSTEMS.find((s) => s.key === sizingType) || SIZING_SYSTEMS[0];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      Array.from(fileList).forEach((f) => formData.append("files", f));
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل رفع الصور");
        return;
      }
      const added = (data.files as Array<{ url: string }>).map((f) => ({
        url: f.url,
        alt: title || "صورة منتج",
        color: "",
        colorHex: "",
      }));
      setImages((prev) => [...prev, ...added]);
      showToast("تم رفع الصور بنجاح", "success");
    } catch {
      setError("حدث خطأ أثناء رفع الصور");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const togglePresetSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const addCustomSize = () => {
    const cleaned = customSizeInput.trim();
    if (!cleaned) return;
    if (!sizes.includes(cleaned)) {
      setSizes((prev) => [...prev, cleaned]);
    }
    setCustomSizeInput("");
  };

  const addStandaloneColor = () => {
    const cleaned = newColorName.trim();
    if (!cleaned) return;
    const alreadyInImages = images.some((img) => img.color.trim() === cleaned);
    if (alreadyInImages || standaloneColors.some((c) => c.name === cleaned)) {
      showToast("هذا اللون مضاف بالفعل", "error");
      return;
    }
    setStandaloneColors((prev) => [...prev, { name: cleaned, hex: newColorHex }]);
    setNewColorName("");
    setNewColorHex("");
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setImages(copy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (images.length === 0) {
      setError("يرجى رفع صورة واحدة على الأقل للمنتج.");
      return;
    }

    const combinedColors: ColorSwatch[] = [];
    const seenColorNames = new Set<string>();
    for (const img of images) {
      const cName = img.color.trim();
      if (cName && !seenColorNames.has(cName)) {
        seenColorNames.add(cName);
        combinedColors.push({
          name: cName,
          hex: img.colorHex || "",
          imageUrl: img.url,
        });
      }
    }
    for (const cItem of standaloneColors) {
      const trimmed = cItem.name.trim();
      if (trimmed && !seenColorNames.has(trimmed)) {
        seenColorNames.add(trimmed);
        combinedColors.push({
          name: trimmed,
          hex: cItem.hex || "",
        });
      }
    }

    const matrixSizes = sizes.length > 0 ? sizes : [""];
    const matrixColors = combinedColors.length > 0 ? combinedColors.map((c) => c.name) : [""];
    const variantsPayload = matrixSizes.flatMap((size) =>
      matrixColors.map((color) => ({
        size,
        color,
        stockQuantity: variantStockMap[`${size}::${color}`] ?? 10,
        lowStockThreshold: 3,
      }))
    );

    const usePerSize = perSizePricing && sizes.length > 0;
    const parsedSizePrices: Record<string, number> = {};
    let computedPrice = Number(price);

    if (usePerSize) {
      for (const s of sizes) {
        const val = Number(sizePrices[s] ?? price);
        if (!Number.isInteger(val) || val < 1) {
          setError(`يرجى إدخال سعر صحيح للمقاس (${s}).`);
          return;
        }
        parsedSizePrices[s] = val;
      }
      computedPrice = Math.min(...Object.values(parsedSizePrices));
    } else if (!Number.isInteger(computedPrice) || computedPrice < 1) {
      setError("يرجى إدخال سعر صحيح للمنتج.");
      return;
    }

    setSaving(true);
    try {
      const endpoint = isEdit
        ? `/api/admin/products/${initialProduct!.id}`
        : "/api/admin/products";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          price: computedPrice,
          compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
          department,
          categoryType,
          inStock,
          maxOrderQuantity: Number(maxOrderQuantity) || 5,
          sizingType,
          sizes,
          sizePrices: usePerSize ? parsedSizePrices : {},
          colors: combinedColors,
          variants: variantsPayload,
          images: images.map((img) => ({ url: img.url, alt: img.alt })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر حفظ المنتج");
        return;
      }

      showToast(isEdit ? "تم تحديث المنتج بنجاح" : "تمت إضافة المنتج بنجاح", "success");
      onSaved(data.product, isEdit);
    } catch {
      setError("حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <OverlayDialog open onClose={onClose} className="zoom-dialog" title={isEdit ? (isAdminRtl ? "تعديل بيانات المنتج" : "Edit Product") : (isAdminRtl ? "إضافة منتج جديد" : "Add New Product")} closeLabel={isAdminRtl ? "إغلاق" : "Close"}>
      <div className="p-4 sm:p-6 space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <h3 className="border-b border-[var(--border)] pb-2 text-base font-semibold">{isAdminRtl ? "البيانات الأساسية" : "Basic details"}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="product-editor-field-1" className="block text-xs font-bold text-[var(--fg)]">
                {isAdminRtl ? "اسم المنتج (بالإنجليزية)" : "Product Name"}
              </label>
              <input id="product-editor-field-1"
                type="text"
                required
                dir="ltr"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Men's Luxury Egyptian Cotton Shirt"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-left text-[var(--fg)]"
              />
              <p className="text-[11px] text-[var(--fg-muted)] flex flex-wrap items-center gap-1.5">
                <span>{isAdminRtl ? "رابط المنتج:" : "Product URL:"}</span>
                <code
                  dir="ltr"
                  className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[var(--accent)]"
                >
                  {isEdit && initialProduct && !/[^\x00-\x7F]/.test(initialProduct.slug)
                    ? `/products/${initialProduct.slug}`
                    : `/products/${toEnglishSlugBase(title) || "item"}`}
                </code>
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="product-editor-field-2" className="block text-xs font-bold text-[var(--fg)]">
                {isAdminRtl ? "القسم" : "Department"}
              </label>
              <select id="product-editor-field-2"
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentKey)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.key} value={d.key}>
                    {DEPARTMENT_TRANSLATIONS[d.key]?.[adminLocale]?.label || d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="product-editor-field-3" className="block text-xs font-bold text-[var(--fg)]">
                {isAdminRtl ? "نوع المنتج (بالإنجليزية)" : "Category Type"}
              </label>
              <input id="product-editor-field-3"
                type="text"
                required
                dir="ltr"
                value={categoryType}
                onChange={(e) => setCategoryType(e.target.value)}
                placeholder="e.g. Shirt, Trousers, Abaya"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-left text-[var(--fg)]"
              />
              <div className="flex flex-wrap gap-1 pt-1">
                {(recentCategoriesByDepartment[department] || CATEGORY_SUGGESTIONS[department] || []).map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => setCategoryType(sug)}
                    className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="product-editor-field-4" className="block text-xs font-bold text-[var(--fg)]">
                {isAdminRtl ? "الحد الأقصى للكمية في الطلب الواحد" : "Max Order Quantity"}
              </label>
              <input id="product-editor-field-4"
                type="number"
                required
                min={1}
                max={50}
                value={maxOrderQuantity}
                onChange={(e) => setMaxOrderQuantity(e.target.value)}
                placeholder="5"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)]"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-3 pt-1">
              <input
                id="inStockCheck"
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <label htmlFor="inStockCheck" className="text-sm font-bold text-[var(--fg)]">
                {isAdminRtl
                  ? "متوفر للطلب حالياً (متوفر / غير متوفر)"
                  : "Available for ordering (In Stock)"}
              </label>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="product-editor-field-5" className="block text-xs font-bold text-[var(--fg)]">
                {isAdminRtl ? "وصف المنتج (بالإنجليزية)" : "Product Description"}
              </label>
              <textarea id="product-editor-field-5"
                rows={3}
                required
                dir="ltr"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fabric, fit details, care instructions, and highlights..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-left text-[var(--fg)]"
              />
            </div>
          </div>

          {/* Dynamic Sizing System */}
          <h3 className="border-b border-[var(--border)] pb-2 text-base font-semibold">{isAdminRtl ? "المقاسات" : "Sizes"}</h3>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label htmlFor="product-editor-field-6" className="text-xs font-bold text-[var(--fg)]">
                {isAdminRtl ? "نظام المقاسات" : "Sizing System"}
              </label>
              <select id="product-editor-field-6"
                value={sizingType}
                onChange={(e) => {
                  const nextType = e.target.value as SizingTypeKey;
                  setSizingType(nextType);
                  const found = SIZING_SYSTEMS.find((s) => s.key === nextType);
                  if (found && found.presets.length > 0 && !isEdit) {
                    setSizes([...found.presets.slice(0, 4)]);
                  }
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--fg)]"
              >
                {SIZING_SYSTEMS.map((sys) => {
                  const enLabels: Record<string, string> = {
                    LETTERS: "Letters (S, M, L, XL, XXL)",
                    NUMERIC: "Numeric (Shoes / Waist)",
                    SMALL_NUMERIC: "Small Numeric (1, 2, 3, 4)",
                    ONE_SIZE: "One Size / Bedding Dimensions",
                    CUSTOM: "Custom Sizes",
                  };
                  return (
                    <option key={sys.key} value={sys.key}>
                      {isAdminRtl ? sys.label : enLabels[sys.key] || sys.label}
                    </option>
                  );
                })}
              </select>
            </div>

            {activeSizingDef.presets.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {activeSizingDef.presets.map((preset) => {
                  const active = sizes.includes(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => togglePresetSize(preset)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)]"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={customSizeInput}
                onChange={(e) => setCustomSizeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomSize();
                  }
                }}
                placeholder={
                  isAdminRtl
                    ? "أضف مقاساً مخصصاً (مثلاً: 240×260 سم أو 4XL)"
                    : "Add custom size (e.g. 240×260 cm or 4XL)"
                }
                className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-left text-[var(--fg)]"
              />
              <button
                type="button"
                onClick={addCustomSize}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAdminRtl ? "إضافة" : "Add"}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {sizes.length === 0 && (
                <span className="text-[11px] text-[var(--fg-muted)]">
                  {isAdminRtl
                    ? "لا توجد مقاسات مضافة (سيتم عرض المنتج بدون مقاس)."
                    : "No sizes added (product will be displayed without size selection)."}
                </span>
              )}
              {sizes.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/30 px-2.5 py-1 text-xs font-bold text-[var(--fg)]"
                >
                  <span>{s}</span>
                  <button
                    type="button"
                    onClick={() => setSizes((prev) => prev.filter((item) => item !== s))}
                    className="text-rose-500 hover:text-rose-700"
                    aria-label={isAdminRtl ? `حذف مقاس ${s}` : `Remove size ${s}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Price Section */}
          <h3 className="border-b border-[var(--border)] pb-2 text-base font-semibold">{isAdminRtl ? "الأسعار" : "Pricing"}</h3>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="product-editor-field-7" className="block text-xs font-bold text-[var(--fg)]">
                {isAdminRtl ? "السعر (ج.م)" : "Price (EGP)"}
              </label>
              {sizes.length > 0 && (
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--fg)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={perSizePricing}
                    onChange={(e) => setPerSizePricing(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>{isAdminRtl ? "كل مقاس بسعر" : "Per-size pricing"}</span>
                </label>
              )}
            </div>

            {perSizePricing && sizes.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {sizes.map((s) => (
                  <div key={s} className="space-y-1">
                    <label className="block text-[11px] font-bold text-[var(--fg-muted)]">
                      {isAdminRtl ? `سعر مقاس ${s} (ج.م)` : `Price for ${s} (EGP)`}
                    </label>
                    <input id="product-editor-field-7"
                      type="number"
                      required
                      min={1}
                      value={sizePrices[s] ?? price}
                      onChange={(e) =>
                        setSizePrices((prev) => ({ ...prev, [s]: e.target.value }))
                      }
                      placeholder="450"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--fg)]"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="450"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--fg)]"
                />
                <input
                  type="number"
                  min={1}
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  placeholder={
                    isAdminRtl ? "السعر قبل الخصم (اختياري)" : "Original Price (optional)"
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--fg)]"
                />
              </div>
            )}
          </div>

          {/* Multi-Image & Colors Upload */}
          <h3 className="border-b border-[var(--border)] pb-2 text-base font-semibold">{isAdminRtl ? "الصور" : "Images"}</h3>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[var(--fg)]">
                {isAdminRtl
                  ? `صور وألوان المنتج (${images.length})`
                  : `Product Images & Colors (${images.length})`}
              </label>
              <label className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] cursor-pointer hover:opacity-90">
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>
                  {uploading
                    ? isAdminRtl ? "جاري الرفع..." : "Uploading..."
                    : isAdminRtl ? "رفع صور من الجهاز" : "Upload Images"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="relative rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden"
                  >
                    <img
                      src={img.url}
                      alt={img.alt}
                      className="h-28 w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute top-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] text-white">
                        {isAdminRtl ? "رئيسية" : "Primary"}
                      </span>
                    )}
                    <div className="p-1.5 border-t border-[var(--border)] bg-[var(--bg)] flex items-center gap-1.5">
                      <ColorSwatchPicker
                        value={img.colorHex}
                        isRtl={isAdminRtl}
                        onChange={(hex) =>
                          setImages((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, colorHex: hex } : item
                            )
                          )
                        }
                      />
                      <input
                        type="text"
                        dir="ltr"
                        autoComplete="off"
                        value={img.color}
                        onChange={(e) =>
                          setImages((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, color: e.target.value } : item
                            )
                          )
                        }
                        placeholder={isAdminRtl ? "لون الصورة" : "Color name"}
                        className="w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 text-[11px] text-left text-[var(--fg)]"
                      />
                    </div>
                    <div className="flex items-center justify-between p-1.5 bg-[var(--bg-elevated)]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveImage(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] disabled:opacity-30"
                          title={isAdminRtl ? "تقديم" : "Move Up"}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 1)}
                          disabled={idx === images.length - 1}
                          className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] disabled:opacity-30"
                          title={isAdminRtl ? "تأخير" : "Move Down"}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1 text-rose-500 hover:text-rose-700"
                        title={isAdminRtl ? "إزالة الصورة" : "Remove Image"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Standalone Colors Builder */}
          <h3 className="border-b border-[var(--border)] pb-2 text-base font-semibold">{isAdminRtl ? "الألوان" : "Colors"}</h3>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
            <div>
              <label className="block text-xs font-bold text-[var(--fg)]">
                {isAdminRtl
                  ? "ألوان إضافية بدون صورة (اختياري)"
                  : "Additional Colors Without Image (Optional)"}
              </label>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                {isAdminRtl
                  ? "يمكنك كتابة لون كل صورة أسفلها مباشرة، أو إضافة ألوان هنا بدون ربطها بصورة."
                  : "You can assign a color directly under each image, or add standalone colors here."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ColorSwatchPicker
                value={newColorHex}
                isRtl={isAdminRtl}
                onChange={setNewColorHex}
              />
              <input
                type="text"
                dir="ltr"
                autoComplete="off"
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addStandaloneColor();
                  }
                }}
                placeholder={isAdminRtl ? "اسم اللون (مثلاً: Navy)" : "Color name (e.g. Navy)"}
                className="flex-1 min-w-40 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-left text-[var(--fg)]"
              />
              <button
                type="button"
                onClick={addStandaloneColor}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAdminRtl ? "إضافة لون" : "Add Color"}</span>
              </button>
            </div>

            {standaloneColors.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {standaloneColors.map((c) => (
                  <span
                    key={c.name}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold"
                  >
                    {c.hex && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                        style={{ backgroundColor: c.hex }}
                      />
                    )}
                    <span>{c.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setStandaloneColors((prev) => prev.filter((item) => item.name !== c.name))
                      }
                      className="text-rose-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Per-Variant Inventory Matrix */}
          <h3 className="border-b border-[var(--border)] pb-2 text-base font-semibold">{isAdminRtl ? "مخزون الخيارات" : "Inventory by variant"}</h3>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[var(--fg)]">
                {isAdminRtl ? "المخزون لكل مقاس ولون" : "Per-Variant Inventory"}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={bulkStockQty}
                  onChange={(e) => setBulkStockQty(e.target.value)}
                  className="w-20 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const qty = Math.max(0, Number(bulkStockQty) || 0);
                    const allColorNames = Array.from(
                      new Set([
                        ...images.map((i) => i.color.trim()).filter(Boolean),
                        ...standaloneColors.map((c) => c.name.trim()).filter(Boolean),
                      ])
                    );
                    const mSizes = sizes.length > 0 ? sizes : [""];
                    const mColors = allColorNames.length > 0 ? allColorNames : [""];
                    const next: Record<string, number> = {};
                    for (const s of mSizes) {
                      for (const c of mColors) {
                        next[`${s}::${c}`] = qty;
                      }
                    }
                    setVariantStockMap(next);
                  }}
                  className="rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-bold hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition"
                >
                  {isAdminRtl ? "تطبيق الكمية على الكل" : "Apply qty to all"}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {(sizes.length > 0 ? sizes : [""]).flatMap((size) => {
                const cNames = Array.from(
                  new Set([
                    ...images.map((i) => i.color.trim()).filter(Boolean),
                    ...standaloneColors.map((c) => c.name.trim()).filter(Boolean),
                  ])
                );
                return (cNames.length > 0 ? cNames : [""]).map((color) => {
                  const key = `${size}::${color}`;
                  return (
                    <div key={key} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px]">
                      <span className="truncate font-semibold">
                        {[size, color].filter(Boolean).join(" / ") || "Default"}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={variantStockMap[key] ?? 10}
                        onChange={(e) =>
                          setVariantStockMap((prev) => ({
                            ...prev,
                            [key]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-14 rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 text-center"
                      />
                    </div>
                  );
                });
              })}
            </div>
          </div>

          <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-[var(--border)] bg-white py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)]"
            >
              <span>{isAdminRtl ? "إلغاء" : "Cancel"}</span>
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isEdit
                  ? isAdminRtl ? "حفظ التعديلات" : "Save Changes"
                  : isAdminRtl ? "إضافة المنتج" : "Add Product"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </OverlayDialog>
  );
}
