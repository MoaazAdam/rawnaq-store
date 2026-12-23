"use client";

import { AdminPageHeading } from "@/components/admin/AdminPageHeading";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useAdminLocale, useToast } from "@/components/providers/AppProviders";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

interface BranchRow {
  id: string;
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
  cityAr: string;
  cityEn: string;
  bookingPhone: string;
  hoursAr: string;
  hoursEn: string;
  isActive: boolean;
}

export default function AdminBranchesPage() {
  const { isAdminRtl } = useAdminLocale();
  const { showToast } = useToast();
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BranchRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    address: "",
    city: "",
    bookingPhone: "",
    hours: "",
  });

  async function load() {
    const res = await fetch("/api/admin/branches");
    if (res.ok) {
      const d = await res.json();
      setBranches(d.branches || []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/branches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameAr: form.name,
        nameEn: form.name,
        addressAr: form.address,
        addressEn: form.address,
        cityAr: form.city,
        cityEn: form.city,
        bookingPhone: form.bookingPhone,
        hoursAr: form.hours,
        hoursEn: form.hours,
      }),
    });
    if (res.ok) {
      showToast(isAdminRtl ? "تم إضافة الفرع بنجاح!" : "Branch created!", "success");
      setShowForm(false);
      setForm({ name: "", address: "", city: "", bookingPhone: "", hours: "" });
      void load();
    } else {
      const d = await res.json();
      showToast(d.error || (isAdminRtl ? "تعذر إضافة الفرع" : "Error creating branch"), "error");
    }
  }

  async function toggleActive(b: BranchRow) {
    const res = await fetch(`/api/admin/branches/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !b.isActive }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(
        d.error ||
          (isAdminRtl
            ? "لا يمكن تعطيل آخر فرع نشط."
            : "Cannot deactivate the last active branch."),
        "error"
      );
      return;
    }
    showToast(isAdminRtl ? "تم تحديث حالة الفرع" : "Branch status updated", "success");
    void load();
  }

  async function confirmRemoveBranch() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/branches/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(
          d.error ||
            (isAdminRtl
              ? "لا يمكن حذف آخر فرع في المتجر."
              : "Cannot delete the last remaining branch."),
          "error"
        );
        return;
      }
      showToast(isAdminRtl ? "تم حذف الفرع بنجاح" : "Branch deleted", "success");
      setDeleteTarget(null);
      void load();
    } finally {
      setDeleting(false);
    }
  }

  const isOnlyBranch = branches.length <= 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <AdminPageHeading title={isAdminRtl ? "إدارة الفروع" : "Branches"} />
          <p className="text-xs text-[var(--fg-muted)] mt-1">
            {isAdminRtl
              ? "يجب الإبقاء على فرع واحد نشط على الأقل لاستلام الطلبات."
              : "At least one active branch must remain for store pickups."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--accent-fg)]"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdminRtl ? "إضافة فرع" : "Add Branch"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="branches-field-1" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "اسم الفرع *" : "Branch Name *"}
            </label>
            <input id="branches-field-1"
              required
              placeholder={isAdminRtl ? "مثال: فرع المعادي" : "e.g. Maadi Branch"}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="branches-field-2" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "المدينة / المنطقة *" : "City / Area *"}
            </label>
            <input id="branches-field-2"
              required
              placeholder={isAdminRtl ? "مثال: القاهرة" : "e.g. Cairo"}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="branches-field-3" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "العنوان التفصيلي *" : "Full Address *"}
            </label>
            <input id="branches-field-3"
              required
              placeholder={
                isAdminRtl
                  ? "مثال: شارع 9، بجوار محطة المترو، المعادي"
                  : "e.g. Street 9, next to Metro station, Maadi"
              }
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="branches-field-4" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "رقم هاتف الحجز *" : "Booking Phone *"}
            </label>
            <input id="branches-field-4"
              required
              dir="ltr"
              placeholder="01000000003"
              value={form.bookingPhone}
              onChange={(e) => setForm({ ...form, bookingPhone: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="branches-field-5" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "مواعيد العمل *" : "Working Hours *"}
            </label>
            <input id="branches-field-5"
              required
              placeholder={
                isAdminRtl
                  ? "مثال: يومياً من 10 صباحاً حتى 11 مساءً"
                  : "e.g. Daily 10:00 AM – 11:00 PM"
              }
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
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
              {isAdminRtl ? "حفظ الفرع" : "Save Branch"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {branches.map((b) => (
          <div
            key={b.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--fg)]">
                {isAdminRtl ? b.nameAr : b.nameEn}
              </h2>
              <button
                type="button"
                onClick={() => void toggleActive(b)}
                className={`rounded-full px-2.5 py-0.5 font-bold ${
                  b.isActive
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                }`}
              >
                {b.isActive
                  ? isAdminRtl ? "مفعل" : "Active"
                  : isAdminRtl ? "معطل" : "Inactive"}
              </button>
            </div>
            <p className="text-[var(--fg-muted)]">{isAdminRtl ? b.addressAr : b.addressEn}</p>
            <p className="text-[var(--fg-muted)]">
              {isAdminRtl ? b.hoursAr : b.hoursEn} • <span dir="ltr">{b.bookingPhone}</span>
            </p>
            <div className="pt-2 flex items-center justify-between gap-2 border-t border-[var(--border)]">
              {isOnlyBranch ? (
                <span className="text-[11px] text-[var(--fg-muted)]">
                  {isAdminRtl
                    ? "لا يمكن حذف آخر فرع في المتجر"
                    : "Last branch cannot be deleted"}
                </span>
              ) : (
                <span />
              )}
              <button
                type="button"
                disabled={isOnlyBranch}
                onClick={() => setDeleteTarget(b)}
                className="inline-flex items-center gap-1 text-rose-500 hover:underline disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline"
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
        title={isAdminRtl ? "تأكيد حذف الفرع" : "Confirm Branch Deletion"}
        description={
          isAdminRtl
            ? `هل أنت متأكد من حذف فرع "${deleteTarget?.nameAr || ""}"؟ لا يمكن التراجع عن هذا الإجراء.`
            : `Are you sure you want to delete "${deleteTarget?.nameEn || ""}"? This action cannot be undone.`
        }
        confirmLabel={isAdminRtl ? "نعم، حذف الفرع" : "Yes, Delete"}
        cancelLabel={isAdminRtl ? "إلغاء" : "Cancel"}
        onConfirm={() => void confirmRemoveBranch()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
