"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

export function OverlayDialog({
  open, onClose, title, closeLabel, side, className = "", children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  side?: "start" | "end";
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  closeRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const trigger = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open]);

  useEffect(() => {
    if (previousPath.current !== pathname && open) closeRef.current();
    previousPath.current = pathname;
  }, [pathname, open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`overlay-dialog ${side ? `sheet ${side === "start" ? "start" : ""}` : ""} ${className}`}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}
    >
      <div className={side ? "flex min-h-full flex-col" : ""}>
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] px-4 py-2 sm:px-6">
          <h2 className="text-xl">{title}</h2>
          <button type="button" className="ui-icon shrink-0" aria-label={closeLabel} onClick={onClose}><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
