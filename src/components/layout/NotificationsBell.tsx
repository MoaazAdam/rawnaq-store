"use client";

import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, X } from "lucide-react";
import { useCustomerAuth, useLocale } from "@/components/providers/AppProviders";
import { localizePath } from "@/lib/seo";

interface NotificationDTO {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  type: string;
  href: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsBell() {
  const { customer } = useCustomerAuth();
  const { locale, isRtl } = useLocale();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bannerItem, setBannerItem] = useState<NotificationDTO | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname() || "";

  const loadNotifications = useCallback(async () => {
    if (!customer) {
      setItems([]);
      setUnreadCount(0);
      setBannerItem(null);
      return;
    }
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const list = (data.notifications || []) as NotificationDTO[];
      setItems(list);
      setUnreadCount(data.unreadCount || 0);

      const newestUnread = list.find((n) => !n.isRead);
      if (newestUnread) {
        const seenKey = `rawnaq_notif_banner_${newestUnread.id}`;
        try {
          if (!sessionStorage.getItem(seenKey)) {
            setBannerItem(newestUnread);
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
  }, [customer]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!customer) return null;

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      setBannerItem(null);
    }
  }

  async function markOneRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  function dismissBanner() {
    if (bannerItem) {
      try {
        sessionStorage.setItem(`rawnaq_notif_banner_${bannerItem.id}`, "1");
      } catch {
        // ignore
      }
    }
    setBannerItem(null);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={isRtl ? "الإشعارات" : "Notifications"}
        aria-expanded={open}
        className="ui-icon relative"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--accent-fg)]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute end-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-48px)] overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <span className="text-sm font-bold text-[var(--fg)]">
              {isRtl ? "الإشعارات" : "Notifications"}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{isRtl ? "تحديد الكل كمقروء" : "Mark all read"}</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border)]">
            {items.length === 0 ? (
              <p className="p-6 text-center text-xs text-[var(--fg-muted)]">
                {isRtl ? "لا توجد إشعارات حالياً" : "No notifications yet"}
              </p>
            ) : (
              items.map((n) => (
                <Link
                  key={n.id}
                  href={localizePath(n.href || "/orders", locale)}
                  onClick={() => {
                    if (!n.isRead) void markOneRead(n.id);
                    setOpen(false);
                  }}
                  className={`block px-4 py-3 text-xs transition hover:bg-[var(--bg-subtle)] ${
                    !n.isRead ? "bg-[var(--accent-soft)]/50" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-[var(--fg)]">
                      {isRtl ? n.titleAr : n.titleEn}
                    </span>
                    {!n.isRead && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
                    )}
                  </div>
                  <p className="mt-1 text-[var(--fg-muted)] leading-relaxed">
                    {isRtl ? n.bodyAr : n.bodyEn}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}

      {/* Unread highlight toast banner on site open */}
      {bannerItem && !open && !pathname.includes("/checkout") && createPortal(
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg-elevated)] p-4 shadow-2xl ${
            isRtl ? "right-4" : "left-4"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-extrabold text-[var(--accent)]">
                {isRtl ? bannerItem.titleAr : bannerItem.titleEn}
              </p>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                {isRtl ? bannerItem.bodyAr : bannerItem.bodyEn}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label={isRtl ? "تجاهل" : "Dismiss"}
              className="text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Link
              href={localizePath(bannerItem.href || "/orders", locale)}
              onClick={() => {
                void markOneRead(bannerItem.id);
                dismissBanner();
              }}
              className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11px] font-bold text-[var(--accent-fg)]"
            >
              {isRtl ? "عرض التفاصيل" : "View Details"}
            </Link>
            <button
              type="button"
              onClick={dismissBanner}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-[11px] font-semibold text-[var(--fg-muted)]"
            >
              {isRtl ? "تجاهل" : "Dismiss"}
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
