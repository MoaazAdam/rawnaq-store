import type { Metadata } from "next";
import Link from "next/link";
import { Award, HeartHandshake, ShieldCheck, MapPin, Clock, Phone } from "lucide-react";
import { prisma } from "@/lib/db";
import { getServerLocale } from "@/lib/i18n-server";
import { getPublicStoreConfig } from "@/lib/config";
import { buildAlternates, localizePath } from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const cfg = getPublicStoreConfig();
  const isAr = locale === "ar";
  return {
    title: isAr ? `من نحن | ${cfg.storeName}` : `About Us | ${cfg.storeName}`,
    description: isAr
      ? "تعرف على قصة متجر رَونق للأزياء الجاهزة والمفروشات القطنية المصرية الفاخرة وفروعنا في القاهرة."
      : "Learn about Rawnaq's story, Egyptian cotton quality standards, and Cairo branches.",
    alternates: buildAlternates("/about", locale),
  };
}

export default async function AboutPage() {
  const locale = await getServerLocale();
  const isAr = locale === "ar";
  const branches = await prisma.branch.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const pillars = [
    {
      icon: Award,
      title: isAr ? "خامات منتقاة بعناية" : "Curated Premium Materials",
      desc: isAr
        ? "نختار القطن المصري طويل التيلة والكتان والكريب الفاخر لضمان راحة وجودة تدوم طويلاً."
        : "We source long-staple Egyptian cotton, pure linen, and royal crepe built for lasting comfort.",
    },
    {
      icon: ShieldCheck,
      title: isAr ? "أسعار واضحة وتجربة شفافة" : "Transparent Pricing",
      desc: isAr
        ? "بدون رسوم مخفية، مع حجز مجاني من الفروع وتوصيل محلي بسعر ثابت وواضح."
        : "Zero hidden fees, free branch pickup, and flat-rate local delivery across our zones.",
    },
    {
      icon: HeartHandshake,
      title: isAr ? "سياسة استبدال واسترجاع مرنة" : "Easy 14-Day Returns",
      desc: isAr
        ? "يمكنك تقديم طلب استبدال مقاس أو لون أو إرجاع بسهولة مباشرة من صفحة طلباتك."
        : "Request size/color exchanges or returns effortlessly right from your Orders dashboard.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-8 sm:p-12 space-y-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            {isAr ? "رَونق — Rawnaq" : "Rawnaq — رَونق"}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--fg)]">
            {isAr ? "من نحن" : "About Us"}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-[var(--fg-muted)]">
            {isAr
              ? "رَونق هو متجر متخصص في الأزياء الجاهزة لجميع أفراد الأسرة (رجالي، حريمي، أطفال)، المفروشات الفندقية المصنوعة من القطن المصري، والأحذية المختارة بعناية. صممنا تجربة تسوق بسيطة وسلسة تتيح لك تصفح التشكيلة وحجز طلبك للاستلام المجاني من الفرع أو التوصيل السريع حتى باب المنزل."
              : "Rawnaq is a curated destination for family ready-to-wear fashion (Men, Women, Kids), hotel-grade Egyptian cotton bedding, and everyday footwear. We built a seamless shopping experience offering free in-store pickup and reliable local delivery."}
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-3"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold text-[var(--fg)]">{p.title}</h2>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </section>

        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[var(--fg)]">
                {isAr ? "فروعنا" : "Our Branches"}
              </h2>
              <p className="text-sm text-[var(--fg-muted)] mt-1">
                {isAr
                  ? "زورنا في أقرب فرع أو احجز طلبك أونلاين واستلمه مجاناً."
                  : "Visit our nearest showroom or reserve online for free pickup."}
              </p>
            </div>
            <Link
              href={localizePath("/contact", locale)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] transition"
            >
              {isAr ? "تواصل معنا" : "Contact Us"}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {branches.map((branch) => (
              <article
                key={branch.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-3"
              >
                <h3 className="text-lg font-bold text-[var(--fg)]">
                  {isAr ? branch.nameAr : branch.nameEn}
                </h3>
                {(branch.descriptionAr || branch.descriptionEn) && (
                  <p className="text-sm text-[var(--fg-muted)]">
                    {isAr ? branch.descriptionAr : branch.descriptionEn}
                  </p>
                )}
                <div className="space-y-1.5 text-sm text-[var(--fg-muted)] pt-1">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>{isAr ? branch.addressAr : branch.addressEn}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>{isAr ? branch.hoursAr : branch.hoursEn}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <a
                      href={`tel:${branch.bookingPhone}`}
                      dir="ltr"
                      className="font-semibold text-[var(--fg)] hover:text-[var(--accent)]"
                    >
                      {branch.bookingPhone}
                    </a>
                    <span className="text-[11px] rounded-full border border-[var(--border)] px-2 py-0.5">
                      {isAr ? "رقم تجريبي للعرض" : "Demo placeholder number"}
                    </span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <StoreFooter />
    </div>
  );
}
