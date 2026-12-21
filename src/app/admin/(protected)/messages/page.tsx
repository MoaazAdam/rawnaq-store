"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Phone, Mail } from "lucide-react";
import { useAdminLocale, useToast } from "@/components/providers/AppProviders";

interface ContactMsg {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  subject: string;
  message: string;
  status: "NEW" | "IN_PROGRESS" | "RESOLVED";
  adminReplyNote: string | null;
  createdAt: string;
}

export default function AdminMessagesPage() {
  const { isAdminRtl } = useAdminLocale();
  const { showToast } = useToast();
  const [messages, setMessages] = useState<ContactMsg[]>([]);

  async function load() {
    const res = await fetch("/api/admin/messages");
    if (res.ok) {
      const d = await res.json();
      setMessages(d.messages || []);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function updateStatus(id: string, status: string) {
    const res = await fetch(`/api/admin/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(isAdminRtl ? "تم تحديث الحالة" : "Status updated", "success");
      void load();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[var(--fg)]">
        <MessageSquare className="w-6 h-6 text-[var(--accent)]" />
        <span>{isAdminRtl ? "رسائل التواصل" : "Contact Inbox"}</span>
      </h1>

      <div className="space-y-3">
        {messages.map((m) => (
          <div key={m.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-sm font-bold text-[var(--fg)]">{m.subject}</span>
                <p className="text-[var(--fg-muted)] mt-0.5">{m.name}</p>
              </div>
              <select
                value={m.status}
                onChange={(e) => void updateStatus(m.id, e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="NEW">{isAdminRtl ? "جديدة" : "New"}</option>
                <option value="IN_PROGRESS">{isAdminRtl ? "قيد المتابعة" : "In Progress"}</option>
                <option value="RESOLVED">{isAdminRtl ? "تم الحل" : "Resolved"}</option>
              </select>
            </div>
            <p className="text-sm text-[var(--fg)] leading-relaxed">{m.message}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1 text-[var(--accent)] font-semibold" dir="ltr">
                <Phone className="w-3.5 h-3.5" /> {m.phone}
              </a>
              {m.email && (
                <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 text-[var(--fg-muted)]" dir="ltr">
                  <Mail className="w-3.5 h-3.5" /> {m.email}
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
