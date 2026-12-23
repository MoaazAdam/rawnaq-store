import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { MapPin, Clock, MessageCircle, ArrowLeft, ArrowRight, HelpCircle } from "lucide-react";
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
import { HeroCollage, DepartmentImage } from "@/components/store/HeroCollage";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProductCard } from "@/components/store/ProductCard";
import { storefrontCopy } from "@/components/store/storefront-copy";
import { optimizeImageUrl } from "@/lib/media";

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
  const hoursDisplay = storeConfig.hours;
  const addressDisplay = storeConfig.address;
  const c = storefrontCopy(locale);
  const featured = products.filter(p => p.inStock).slice(0, 4);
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
        <section className="rawnaq-hero">
          <div className="page-wrap rawnaq-hero-inner">
            <div className="rawnaq-hero-copy">
              <p className="rawnaq-hero-brand">{t.brandFull}</p>
              <h1 className="editorial-title">{t.heroTitle1}</h1>
              <p className="rawnaq-hero-description">{isRtl
                ? "تشكيلة منتقاة من أزياء الأسرة والمفروشات القطنية والأحذية، مع الاستلام من الفرع أو التوصيل إلى بابك."
                : "Discover curated family fashion, cotton bedding and footwear, with in-store pickup or doorstep delivery."}</p>
              <a href="#catalog" className="ui-button ui-primary">
                {t.browseCollection}<DirectionalArrow size={18} />
              </a>
              <p className="rawnaq-hero-caption">{isRtl ? "أزياء الأسرة · مفروشات فندقية · أحذية مختارة" : "Family fashion · Hotel-quality bedding · Selected footwear"}</p>
            </div>
            <HeroCollage locale={locale} />
          </div>
        </section>

        <section className="page-wrap section-space">
          <h2 className="mb-6 text-3xl">{c.departments}</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {DEPARTMENTS.map((dept) => {
              const label = DEPARTMENT_TRANSLATIONS[dept.key]?.[locale]?.label || dept.label;
              const image = products.find(p => p.department === dept.key && p.inStock && p.images[0]?.url)?.images[0];
              const fallback = dept.key === "FURNISHINGS" ? "/images/hero/hero-bedding.jpg" : dept.key === "FOOTWEAR" ? "/images/hero/hero-footwear.jpg" : "";
              return (
                <Link key={dept.key} href={localizePath(`/collections/${getDepartmentSlug(dept.key)}`, locale)} className="group">
                  <div className="aspect-[4/5] overflow-hidden rounded-[4px] bg-[var(--bg-subtle)]">
                    <DepartmentImage src={image?.url ? optimizeImageUrl(image.url, 600) : fallback} />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <h3 className="text-lg">{label}</h3><DirectionalArrow size={17} className="text-[var(--accent)]" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {featured.length > 0 && <section className="page-wrap pb-12 lg:pb-20">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-3xl">{c.featured}</h2>
            <a href="#catalog" className="ui-button ui-secondary">{c.viewAll}<DirectionalArrow size={16} /></a>
          </div>
          <div className="product-grid">{featured.map(p => <ProductCard key={p.id} product={p} />)}</div>
        </section>}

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

            <div className="divide-y divide-[var(--border)]">
              {storeFaqs.map(faq => <details key={faq.question} className="py-4">
                <summary className="font-semibold text-[var(--fg)]">{faq.question}</summary>
                <p className="mt-2 text-[var(--fg-muted)]">{faq.answer}</p>
              </details>)}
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
