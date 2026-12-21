import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { MapPin, Clock, MessageCircle, ArrowLeft, ArrowRight, Sparkles, ShieldCheck, Truck, HelpCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { loadProductStatsMap, serializeProduct } from "@/lib/products";
import { getPublicStoreConfig } from "@/lib/config";
import { DEPARTMENTS } from "@/lib/constants";
import { getServerLocale } from "@/lib/i18n-server";
import { DEPARTMENT_TRANSLATIONS, getCurrencyLabel, translateArea, UI_STRINGS } from "@/lib/i18n";
import {
  buildAlternates,
  buildCollectionJsonLd,
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  getDepartmentSlug,
  getStoreFaqs,
  localizePath,
  toAbsoluteUrl,
} from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { CatalogBrowser } from "@/components/store/CatalogBrowser";
import { HeroCollage } from "@/components/store/HeroCollage";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const storeConfig = getPublicStoreConfig();
  const isAr = locale === "ar";
  const pageUrl = toAbsoluteUrl(localizePath("/", locale));

  const title = isAr
    ? `${storeConfig.storeName} | أزياء عصرية ومفروشات راقية في القاهرة`
    : `${storeConfig.storeName} | Ready-to-Wear Fashion & Fine Bedding in Cairo`;
  const description = isAr
    ? "تصفح تشكيلة رَونق للملابس الجاهزة (رجالي، حريمي، أطفال)، المفروشات القطنية المصرية، والأحذية. استلام مجاني من فروعنا أو توصيل محلي سريع."
    : "Shop Rawnaq's curated collection of Men's, Women's, and Kids' apparel, Egyptian cotton bedding, and footwear with free branch pickup or local Cairo delivery.";

  return {
    title: { absolute: title },
    description,
    alternates: buildAlternates("/", locale),
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
      locale: isAr ? "ar_EG" : "en_US",
      alternateLocale: isAr ? ["en_US"] : ["ar_EG"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function HomePage() {
  const storeConfig = getPublicStoreConfig();
  const locale = await getServerLocale();
  const t = UI_STRINGS[locale];
  const isRtl = locale === "ar";
  const DirectionalArrow = isRtl ? ArrowLeft : ArrowRight;

  const dbProducts = await prisma.product.findMany({
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
    },
    orderBy: [{ inStock: "desc" }, { createdAt: "desc" }],
  });

  const statsMap = await loadProductStatsMap(dbProducts.map((p) => p.id));
  const products = dbProducts.map((p) => serializeProduct(p, statsMap.get(p.id)));
  const areas = storeConfig.allowedDeliveryAreas
    .map((a) => translateArea(a, locale))
    .join(isRtl ? "، " : ", ");
  const hoursDisplay = isRtl ? storeConfig.hours : "Daily 10:00 AM – 11:00 PM";
  const addressDisplay = isRtl
    ? storeConfig.address
    : "Nasr City, Cairo — Main Shopping District (Demo Branch)";
  const storeFaqs = getStoreFaqs(storeConfig, locale);
  const currencyLabel = getCurrencyLabel(locale, storeConfig.currencyLabel);

  const structuredData = [
    buildOrganizationJsonLd(storeConfig, locale),
    buildWebsiteJsonLd(storeConfig, locale),
    buildCollectionJsonLd({
      title: t.brandFull,
      description: t.heroDesc,
      path: "/",
      products,
      locale,
    }),
    buildFaqJsonLd(storeFaqs),
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={structuredData} />
      <StoreHeader />

      <main className="flex-1">
        {/* Editorial Split Hero */}
        <section className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--bg-elevated)]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.brandFull}</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--fg)] leading-[1.2]">
                  {t.heroTitle1}
                  <span className="block text-[var(--accent)] mt-1">{t.heroTitle2}</span>
                </h1>

                <p className="text-base sm:text-lg text-[var(--fg-muted)] max-w-xl leading-relaxed">
                  {t.heroDesc}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#catalog"
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3.5 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 transition shadow-sm"
                  >
                    <span>{t.browseCollection}</span>
                    <DirectionalArrow className="w-4 h-4" />
                  </a>
                  <a
                    href={storeConfig.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-3.5 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.askWhatsapp}</span>
                  </a>
                </div>

                {/* Trust Pillars */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
                  <div className="flex items-center gap-2.5 text-xs text-[var(--fg-muted)]">
                    <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>{t.instantShopping}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[var(--fg-muted)]">
                    <Truck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>
                      {t.deliveryInside} {areas} ({storeConfig.deliveryFeeEgp} {currencyLabel})
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[var(--fg-muted)]">
                    <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>{hoursDisplay}</span>
                  </div>
                </div>
              </div>

              {/* Editorial Visual Collage */}
              <div className="lg:col-span-6">
                <HeroCollage locale={locale} />
              </div>
            </div>

            {/* Department Strip */}
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {DEPARTMENTS.map((dept) => {
                const deptText = DEPARTMENT_TRANSLATIONS[dept.key]?.[locale] || dept;
                return (
                  <Link
                    key={dept.key}
                    href={localizePath(`/collections/${getDepartmentSlug(dept.key)}`, locale)}
                    className="group rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 transition-all hover:border-[var(--accent)] hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                        {deptText.label}
                      </span>
                      <DirectionalArrow
                        className={`w-4 h-4 shrink-0 text-[var(--fg-muted)] group-hover:text-[var(--accent)] transition-transform ${
                          isRtl ? "group-hover:-translate-x-1" : "group-hover:translate-x-1"
                        }`}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--fg-muted)] line-clamp-2">
                      {deptText.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Catalog Browser */}
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] animate-pulse"
                />
              ))}
            </div>
          }
        >
          <CatalogBrowser initialProducts={products} />
        </Suspense>

        {/* Store Facts & FAQ (GEO Citability) */}
        <section
          aria-labelledby="store-faq-heading"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12"
        >
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{isRtl ? "دليل التسوق والأسئلة الشائعة" : "Shopping Guide & FAQs"}</span>
                </div>
                <h2 id="store-faq-heading" className="text-xl sm:text-2xl font-extrabold text-[var(--fg)]">
                  {isRtl ? `كل ما تحتاج معرفته عن ${storeConfig.shortName}` : `Everything You Need to Know About ${storeConfig.shortName}`}
                </h2>
              </div>
              <dl className="flex flex-wrap gap-4 text-xs">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2">
                  <dt className="text-[var(--fg-muted)]">{isRtl ? "الاستلام من الفرع" : "In-Store Pickup"}</dt>
                  <dd className="font-bold text-[var(--fg)]">{isRtl ? "مجاناً (0 ج.م)" : "Free (0 EGP)"}</dd>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2">
                  <dt className="text-[var(--fg-muted)]">{isRtl ? "رسوم التوصيل" : "Local Delivery"}</dt>
                  <dd className="font-bold text-[var(--fg)]">
                    {storeConfig.deliveryFeeEgp} {currencyLabel}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2">
                  <dt className="text-[var(--fg-muted)]">{isRtl ? "المناطق المغطاة" : "Zones"}</dt>
                  <dd className="font-bold text-[var(--fg)]">{areas}</dd>
                </div>
              </dl>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {storeFaqs.map((faq) => (
                <article
                  key={faq.question}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 space-y-2"
                >
                  <h3 className="text-sm sm:text-base font-bold text-[var(--fg)]">
                    {faq.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                    {faq.answer}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Branch & Contact Strip */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-14">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-[var(--fg)]">
                {t.visitUs} {t.brandFull}
              </h2>
              <p className="flex items-center gap-2 text-sm text-[var(--fg-muted)]">
                <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>{addressDisplay}</span>
              </p>
              <p className="flex items-center gap-2 text-sm text-[var(--fg-muted)]">
                <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>{hoursDisplay}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={storeConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {t.whatsappContact} (<bdi dir="ltr">{storeConfig.whatsapp}</bdi>)
                </span>
              </a>
              <Link
                href={localizePath("/contact", locale)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-3 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
              >
                <span>{isRtl ? "تواصل معنا والفروع" : "Contact & Branches"}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <StoreFooter />
    </div>
  );
}
