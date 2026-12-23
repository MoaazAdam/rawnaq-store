"use client";

import { Printer } from "lucide-react";

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print ui-button ui-primary"
    >
      <Printer className="w-4 h-4" />
      <span>طباعة الفاتورة / Print Invoice</span>
    </button>
  );
}
