"use client";

import { Printer } from "lucide-react";

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)]"
    >
      <Printer className="w-4 h-4" />
      <span>طباعة الفاتورة / Print Invoice</span>
    </button>
  );
}
