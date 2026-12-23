"use client";

import { AdminPageHeading } from "@/components/admin/AdminPageHeading";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useAdminLocale, useToast } from "@/components/providers/AppProviders";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
}

export default function AdminTeamPage() {
  const { isAdminRtl } = useAdminLocale();
  const { showToast } = useToast();
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [toggleTarget, setToggleTarget] = useState<TeamMember | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "ORDER_MANAGER" });

  async function load() {
    const res = await fetch("/api/admin/team");
    if (res.ok) {
      const d = await res.json();
      setTeam(d.team || []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      showToast(isAdminRtl ? "تم إضافة عضو الفريق!" : "Member added!", "success");
      setShowForm(false);
      setForm({ name: "", email: "", password: "", role: "ORDER_MANAGER" });
      void load();
    } else {
      const d = await res.json();
      showToast(d.error || "Error", "error");
    }
  }

  async function updateMember(id: string, patch: { role?: string; isActive?: boolean }) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/team/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        showToast(isAdminRtl ? "تم تحديث بيانات الموظف" : "Member updated", "success");
        setToggleTarget(null);
        void load();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <AdminPageHeading title={isAdminRtl ? "الفريق والصلاحيات" : "Team & Roles"} />
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--accent-fg)]"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdminRtl ? "إضافة موظف" : "Add Staff"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="team-field-1" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "اسم الموظف *" : "Full Name *"}
            </label>
            <input id="team-field-1"
              required
              placeholder={isAdminRtl ? "مثال: أحمد علي" : "e.g. Ahmed Ali"}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="team-field-2" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "البريد الإلكتروني *" : "Email Address *"}
            </label>
            <input id="team-field-2"
              required
              type="email"
              dir="ltr"
              placeholder="staff@rawnaq-store.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="team-field-3" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "كلمة المرور (8 أحرف على الأقل) *" : "Password (min 8 chars) *"}
            </label>
            <input id="team-field-3"
              required
              type="password"
              minLength={8}
              dir="ltr"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="team-field-4" className="block text-xs font-bold text-[var(--fg)]">
              {isAdminRtl ? "الصلاحية *" : "Role *"}
            </label>
            <select id="team-field-4"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            >
              <option value="SUPER_ADMIN">{isAdminRtl ? "مدير عام (Super Admin)" : "Super Admin"}</option>
              <option value="ORDER_MANAGER">{isAdminRtl ? "مسؤول طلبات ومرتجعات" : "Order Manager"}</option>
              <option value="INVENTORY_MANAGER">{isAdminRtl ? "مسؤول مخزون ومنتجات" : "Inventory Manager"}</option>
            </select>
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
              {isAdminRtl ? "حفظ الحساب" : "Create Account"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {team.map((m) => (
          <div
            key={m.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div>
              <div className="font-bold text-sm text-[var(--fg)]">{m.name}</div>
              <div className="text-[var(--fg-muted)]" dir="ltr">
                {m.email}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={m.role}
                onChange={(e) => void updateMember(m.id, { role: e.target.value })}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs font-bold"
              >
                <option value="SUPER_ADMIN">{isAdminRtl ? "مدير عام" : "Super Admin"}</option>
                <option value="ORDER_MANAGER">{isAdminRtl ? "مسؤول طلبات" : "Order Manager"}</option>
                <option value="INVENTORY_MANAGER">{isAdminRtl ? "مسؤول مخزون" : "Inventory Manager"}</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  m.isActive ? setToggleTarget(m) : void updateMember(m.id, { isActive: true })
                }
                className={`rounded-full px-2.5 py-1 font-bold ${
                  m.isActive
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                }`}
              >
                {m.isActive
                  ? isAdminRtl ? "نشط" : "Active"
                  : isAdminRtl ? "معطل" : "Disabled"}
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmModal
        open={Boolean(toggleTarget)}
        loading={busy}
        title={isAdminRtl ? "تأكيد تعطيل الحساب" : "Confirm Account Deactivation"}
        description={
          isAdminRtl
            ? `هل أنت متأكد من تعطيل حساب "${toggleTarget?.name || ""}" (${toggleTarget?.email || ""})؟`
            : `Are you sure you want to deactivate "${toggleTarget?.name || ""}"?`
        }
        confirmLabel={isAdminRtl ? "نعم، تعطيل" : "Yes, Deactivate"}
        cancelLabel={isAdminRtl ? "إلغاء" : "Cancel"}
        onConfirm={() =>
          toggleTarget && void updateMember(toggleTarget.id, { isActive: false })
        }
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
