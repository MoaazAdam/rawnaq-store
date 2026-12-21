"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useAdminLocale, useToast } from "@/components/providers/AppProviders";

interface ReturnRow {
  id: string;
  referenceCode: string;
  type: string;
  reason: string;
  status: string;
  restocked: boolean;
  adminNote: string | null;
  order: { referenceCode: string; totalAmount: number; paymentStatus: string };
  customerUser: { name: string; email: string; defaultPhone: string | null };
}

export default function AdminReturnsPage() {
  const { isAdminRtl } = useAdminLocale();
  const { showToast } = useToast();
  const [rows, setRows] = useState<ReturnRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/returns");
    if (res.ok) {
      const d = await res.json();
      setRows(d.returns || []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function update(id: string, status: string, restock = false) {
    const res = await fetch(`/api/admin/returns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, restock }),
    });
    if (res.ok) {
      showToast(isAdminRtl ? "تم تحديث طلب الإرجاع" : "Return updated", "success");
      void load();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[var(--fg)]">
        <RotateCcw className="w-6 h-6 text-[var(--accent)]" />
        <span>{isAdminRtl ? "المرتجعات والاستبدال" : "Returns & Exchanges"}</span>
      </h1>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--fg-muted)]">
          {isAdminRtl ? "لا توجد طلبات إرجاع أو استبدال حالياً." : "No return requests yet."}
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-sm text-[var(--fg)]" dir="ltr">{r.referenceCode}</span>
                  <span className="mx-2 text-[var(--fg-muted)]">→</span>
                  <span className="font-mono text-[var(--fg-muted)]" dir="ltr">{r.order.referenceCode}</span>
                  <p className="text-[var(--fg-muted)] mt-0.5">{r.customerUser.name} • {r.type}</p>
                </div>
                <select
                  value={r.status}
                  onChange={(e) => void update(r.id, e.target.value, e.target.value === "RECEIVED" || e.target.value === "COMPLETED")}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-bold"
                >
                  <option value="PENDING">{isAdminRtl ? "قيد المراجعة" : "Pending"}</option>
                  <option value="APPROVED">{isAdminRtl ? "مقبول" : "Approved"}</option>
                  <option value="RECEIVED">{isAdminRtl ? "تم الاستلام" : "Received"}</option>
                  <option value="COMPLETED">{isAdminRtl ? "مكتمل" : "Completed"}</option>
                  <option value="REJECTED">{isAdminRtl ? "مرفوض" : "Rejected"}</option>
                </select>
              </div>
              <p className="text-sm text-[var(--fg)]">{r.reason}</p>
              {r.restocked && (
                <span className="inline-block rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-700">
                  {isAdminRtl ? "تم إعادة القطع للمخزون ✓" : "Restocked ✓"}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
