"use client";

import { AdminPageHeading } from "@/components/admin/AdminPageHeading";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useAdminLocale, useToast } from "@/components/providers/AppProviders";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

interface CouponRow {
  id: string;
  code: string;
  titleAr: string;
  titleEn: string;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minOrderAmount: number;
  usedCount: number;
  usageLimit: number | null;
  isActive: boolean;
}

export default function AdminCouponsPage() {
  const { isAdminRtl } = useAdminLocale();
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CouponRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    code: "",
    title: "",
    type: "PERCENTAGE",
    value: "10",
    minOrderAmount: "0",
    usageLimit: "",
  });

  async function load() {
    const res = await fetch("/api/admin/coupons");
    if (res.ok) {
      const d = await res.json();
      setCoupons(d.coupons || []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: form.code,
        titleAr: form.title,
        titleEn: form.title,
        type: form.type,
        value: Number(form.value),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        isActive: true,
      }),
    });
    if (res.ok) {
      showToast(isAdminRtl ? "تم إنشاء الكوبون بنجاح!" : "Coupon created!", "success");
      setShowForm(false);
      setForm({
        code: "",
        title: "",
        type: "PERCENTAGE",
        value: "10",
        minOrderAmount: "0",
        usageLimit: "",
      });
      void load();
    } else {
      const d = await res.json();
      showToast(d.error || (isAdminRtl ? "تعذر إنشاء الكوبون" : "Error creating coupon"), "error");
    }
  }

  async function toggleCoupon(c: CouponRow) {
    const res = await fetch(`/api/admin/coupons/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    if (res.ok) {
      showToast(isAdminRtl ? "تم تحديث حالة الكوبون" : "Coupon updated", "success");
      void load();
    }
  }

  async function confirmDeleteCoupon() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/coupons/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast(isAdminRtl ? "تم حذف الكوبون بنجاح" : "Coupon deleted", "success");
        setDeleteTarget(null);
        void load();
      } else {
        showToast(isAdminRtl ? "تعذر حذف الكوبون" : "Failed to delete coupon", "error");
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <AdminPageHeading title={isAdminRtl ? "الكوبونات والعروض" : "Coupons & Discounts"} />
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--accent-fg)]"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdminRtl ? "إضافة كوبون" : "Add Coupon"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="coupons-field-1" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "كود الكوبون *" : "Coupon Code *"}
            </label>
            <input id="coupons-field-1"
              required
              dir="ltr"
              placeholder="EID20"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs uppercase text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="coupons-field-2" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "عنوان / وصف العرض *" : "Offer Title / Description *"}
            </label>
            <input id="coupons-field-2"
              required
              placeholder={
                isAdminRtl
                  ? "مثال: خصم 20% بمناسبة العيد على جميع المنتجات"
                  : "e.g. 20% off Eid promotion on all items"
              }
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="coupons-field-3" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "نوع الخصم *" : "Discount Type *"}
            </label>
            <select id="coupons-field-3"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            >
              <option value="PERCENTAGE">{isAdminRtl ? "نسبة مئوية (%)" : "Percentage (%)"}</option>
              <option value="FIXED">{isAdminRtl ? "مبلغ ثابت (ج.م)" : "Fixed Amount (EGP)"}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="coupons-field-4" className="block text-xs font-bold text-[var(--fg)]">
              {form.type === "PERCENTAGE"
                ? isAdminRtl ? "قيمة الخصم (%) *" : "Discount Percentage (%) *"
                : isAdminRtl ? "قيمة الخصم (ج.م) *" : "Discount Amount (EGP) *"}
            </label>
            <input id="coupons-field-4"
              type="number"
              min={1}
              max={form.type === "PERCENTAGE" ? 100 : 100000}
              required
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              placeholder={form.type === "PERCENTAGE" ? "10" : "150"}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="coupons-field-5" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "الحد الأدنى للطلب (ج.م)" : "Minimum Order Amount (EGP)"}
            </label>
            <input id="coupons-field-5"
              type="number"
              min={0}
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
              placeholder="500"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="coupons-field-6" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "الحد الأقصى لعدد الاستخدامات (اختياري)" : "Usage Limit (optional)"}
            </label>
            <input id="coupons-field-6"
              type="number"
              min={1}
              value={form.usageLimit}
              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
              placeholder={isAdminRtl ? "بدون حد" : "Unlimited"}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold"
            >
              {isAdminRtl ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--fg)] px-5 py-2 text-xs font-bold text-[var(--bg)]"
            >
              {isAdminRtl ? "حفظ الكوبون" : "Save Coupon"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-base font-extrabold text-[var(--accent)]" dir="ltr">
                {c.code}
              </span>
              <button
                type="button"
                onClick={() => void toggleCoupon(c)}
                className={`rounded-full px-2.5 py-0.5 font-bold ${
                  c.isActive
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                }`}
              >
                {c.isActive
                  ? isAdminRtl ? "مفعل" : "Active"
                  : isAdminRtl ? "معطل" : "Inactive"}
              </button>
            </div>
            <p className="font-bold text-[var(--fg)]">{isAdminRtl ? c.titleAr : c.titleEn}</p>
            <p className="text-[var(--fg-muted)]">
              {c.type === "PERCENTAGE" ? `${c.value}%` : `${c.value} EGP`} •{" "}
              {isAdminRtl ? "الحد الأدنى:" : "Min:"} {c.minOrderAmount} EGP •{" "}
              {isAdminRtl ? "الاستخدام:" : "Used:"} {c.usedCount}
              {c.usageLimit ? ` / ${c.usageLimit}` : ""}
            </p>
            <div className="flex justify-end pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setDeleteTarget(c)}
                className="inline-flex items-center gap-1 text-rose-500 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isAdminRtl ? "حذف" : "Delete"}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        loading={deleting}
        title={isAdminRtl ? "تأكيد حذف الكوبون" : "Confirm Coupon Deletion"}
        description={
          isAdminRtl
            ? `هل أنت متأكد من حذف الكوبون "${deleteTarget?.code || ""}"؟ لن يتمكن العملاء من استخدامه بعد الحذف.`
            : `Are you sure you want to delete coupon "${deleteTarget?.code || ""}"?`
        }
        confirmLabel={isAdminRtl ? "نعم، حذف الكوبون" : "Yes, Delete"}
        cancelLabel={isAdminRtl ? "إلغاء" : "Cancel"}
        onConfirm={() => void confirmDeleteCoupon()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
