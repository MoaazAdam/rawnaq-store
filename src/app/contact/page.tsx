import type { Metadata } from "next";
import { MapPin, Clock, Phone, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { getServerLocale } from "@/lib/i18n-server";
import { formatWhatsAppUrl, getPublicStoreConfig } from "@/lib/config";
import { buildAlternates } from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { ContactForm } from "@/components/store/ContactForm";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const cfg = getPublicStoreConfig();
  const isAr = locale === "ar";
  return {
    title: isAr ? `تواصل معنا والفروع | ${cfg.storeName}` : `Contact Us & Branches | ${cfg.storeName}`,
    description: isAr
      ? "تواصل مع فريق رَونق لأي استفسار حول المنتجات، الطلبات، أو فروعنا ومواعيد العمل."
      : "Get in touch with Rawnaq for product inquiries, order support, or showroom details.",
    alternates: buildAlternates("/contact", locale),
  };
}

export default async function ContactPage() {
  const locale = await getServerLocale();
  const isAr = locale === "ar";
  const cfg = getPublicStoreConfig();
  const branches = await prisma.branch.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold text-[var(--fg)]">
            {isAr ? "تواصل معنا" : "Contact Us"}
          </h1>
          <p className="text-sm sm:text-base text-[var(--fg-muted)]">
            {isAr
              ? "يسعدنا الرد على جميع استفساراتك. أرسل رسالة عبر النموذج أو تواصل مباشرة مع أقرب فرع."
              : "We're happy to help. Send us a message using the form below or contact any branch directly."}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-5">
            <h2 className="text-xl font-bold text-[var(--fg)]">
              {isAr ? "أرسل لنا رسالة" : "Send us a Message"}
            </h2>
            <ContactForm />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-3">
              <h2 className="text-lg font-bold text-[var(--fg)]">
                {isAr ? "تواصل سريع" : "Quick Actions"}
              </h2>
              <a
                href={cfg.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {isAr ? "محادثة واتساب" : "Chat on WhatsApp"} (<bdi dir="ltr">{cfg.whatsapp}</bdi>)
                </span>
              </a>
            </div>

            {branches.map((branch) => (
              <div
                key={branch.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-2.5"
              >
                <h3 className="text-base font-bold text-[var(--fg)]">
                  {isAr ? branch.nameAr : branch.nameEn}
                </h3>
                <p className="flex items-start gap-2 text-xs text-[var(--fg-muted)]">
                  <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span>{isAr ? branch.addressAr : branch.addressEn}</span>
                </p>
                <p className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                  <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span>{isAr ? branch.hoursAr : branch.hoursEn}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={`tel:${branch.bookingPhone}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] transition"
                  >
                    <Phone className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span dir="ltr">{branch.bookingPhone}</span>
                  </a>
                  {branch.whatsappPhone && (
                    <a
                      href={formatWhatsAppUrl(branch.whatsappPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{isAr ? "واتساب" : "WhatsApp"}</span>
                    </a>
                  )}
                  <span className="text-[11px] text-[var(--fg-muted)]">
                    {isAr ? "رقم تجريبي للعرض" : "Demo placeholder number"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
