"use client";

import { OverlayDialog } from "@/components/ui/OverlayDialog";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({ open, title, description, confirmLabel, cancelLabel, loading = false, onConfirm, onCancel }: ConfirmModalProps) {
  return <OverlayDialog open={open} onClose={() => { if (!loading) onCancel(); }} title={title} closeLabel={cancelLabel}>
    <div className="space-y-5 p-6">
      <p className="text-[var(--fg-muted)]">{description}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="ui-button ui-secondary" onClick={onCancel} disabled={loading}>{cancelLabel}</button>
        <button type="button" className="ui-button bg-[var(--danger)] text-white disabled:opacity-60" onClick={onConfirm} disabled={loading}>{loading ? "…" : confirmLabel}</button>
      </div>
    </div>
  </OverlayDialog>;
}
