"use client";

import { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
import { useLocale } from "@/components/providers/AppProviders";

export function ContactForm() {
  const { isRtl } = useLocale();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            (isRtl ? "تعذر إرسال الرسالة، يرجى المحاولة مرة أخرى." : "Failed to send message.")
        );
      } else {
        setSent(true);
        setName("");
        setEmail("");
        setPhone("");
        setSubject("");
        setMessage("");
      }
    } catch {
      setError(
        isRtl ? "حدث خطأ في الاتصال بالخادم." : "Network error. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
        <h3 className="text-lg font-bold text-[var(--fg)]">
          {isRtl ? "تم استلام رسالتك بنجاح!" : "Message received!"}
        </h3>
        <p className="text-sm text-[var(--fg-muted)]">
          {isRtl
            ? "شكراً لتواصلك مع رَونق. سيراجع فريقنا رسالتك ويتواصل معك في أقرب وقت."
            : "Thank you for reaching out to Rawnaq. Our team will get back to you shortly."}
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
        >
          {isRtl ? "إرسال رسالة أخرى" : "Send Another Message"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-field-1" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
            {isRtl ? "الاسم الكامل *" : "Name *"}
          </label>
          <input id="contact-field-1"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isRtl ? "مثال: محمد أحمد" : "e.g. Mohamed Ahmed"}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-field-2" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
            {isRtl ? "رقم الموبايل *" : "Mobile Number *"}
          </label>
          <input id="contact-field-2"
            type="tel"
            required
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="010XXXXXXXX"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-field-3" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
            {isRtl ? "البريد الإلكتروني (اختياري)" : "Email (optional)"}
          </label>
          <input id="contact-field-3"
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-field-4" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
            {isRtl ? "الموضوع *" : "Subject *"}
          </label>
          <input id="contact-field-4"
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={isRtl ? "استفسار عن منتج أو طلب" : "Product or order inquiry"}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-field-5" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
          {isRtl ? "الرسالة *" : "Message *"}
        </label>
        <textarea id="contact-field-5"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={isRtl ? "اكتب تفاصيل استفسارك هنا..." : "Write your message here..."}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 transition disabled:opacity-50"
      >
        <Send className="w-4 h-4" />
        <span>
          {submitting
            ? isRtl
              ? "جارٍ الإرسال..."
              : "Sending..."
            : isRtl
              ? "إرسال الرسالة"
              : "Send Message"}
        </span>
      </button>
    </form>
  );
}
