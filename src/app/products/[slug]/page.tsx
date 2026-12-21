import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { loadProductStatsMap, serializeProduct } from "@/lib/products";
import { getPublicStoreConfig } from "@/lib/config";
import { getServerLocale } from "@/lib/i18n-server";
import { DEPARTMENT_TRANSLATIONS, localizeProduct } from "@/lib/i18n";
import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildProductJsonLd,
  getDepartmentSlug,
  getProductFaqs,
  localizePath,
  toAbsoluteUrl,
} from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
import { ProductCard } from "@/components/store/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const locale = await getServerLocale();
  const isAr = locale === "ar";

  const dbProduct = await prisma.product.findFirst({
    where: { OR: [{ slug: decoded }, { id: decoded }] },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });

  if (!dbProduct) {
    return {
      title: isAr ? "المنتج غير موجود" : "Product Not Found",
      robots: { index: false, follow: false },
    };
  }

  const product = serializeProduct(dbProduct);
  const localized = localizeProduct(product, locale);
  const canonicalBasePath = `/products/${product.slug}`;
  const pageUrl = toAbsoluteUrl(localizePath(canonicalBasePath, locale));
  const description = localized.description.slice(0, 155);
  const primaryImages =
    product.images.length > 0
      ? product.images.map((img) => ({
          url: toAbsoluteUrl(img.url),
          alt: isAr ? img.alt || localized.title : localized.title,
        }))
      : [{ url: toAbsoluteUrl("/opengraph-image"), alt: localized.title }];

  return {
    title: localized.title,
    description,
    alternates: buildAlternates(canonicalBasePath, locale),
    openGraph: {
      title: localized.title,
      description,
      url: pageUrl,
      type: "website",
      locale: isAr ? "ar_EG" : "en_US",
      alternateLocale: isAr ? ["en_US"] : ["ar_EG"],
      images: primaryImages,
    },
    twitter: {
      card: "summary_large_image",
      title: localized.title,
      description,
      images: primaryImages.map((img) => img.url),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const locale = await getServerLocale();

  const dbProduct = await prisma.product.findFirst({
    where: { OR: [{ slug: decoded }, { id: decoded }] },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
    },
  });

  if (!dbProduct) {
    notFound();
  }

  // Enforce canonical slug URL when accessed by product ID
  if (decoded !== dbProduct.slug) {
    permanentRedirect(localizePath(`/products/${dbProduct.slug}`, locale));
  }

  const statsMap = await loadProductStatsMap([dbProduct.id]);
  const product = serializeProduct(dbProduct, statsMap.get(dbProduct.id));
  const localized = localizeProduct(product, locale);
  const storeConfig = getPublicStoreConfig();

  const relatedDb = await prisma.product.findMany({
    where: {
      department: dbProduct.department,
      id: { not: dbProduct.id },
    },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
    },
    take: 4,
    orderBy: { createdAt: "desc" },
  });

  const related = relatedDb.map((p) => serializeProduct(p));
  const deptLabel =
    DEPARTMENT_TRANSLATIONS[product.department]?.[locale]?.label || product.department;
  const deptSlug = getDepartmentSlug(product.department);
  const productFaqs = getProductFaqs(product, storeConfig, locale);

  const structuredData = [
    buildBreadcrumbJsonLd([
      { name: locale === "ar" ? "الرئيسية" : "Home", path: localizePath("/", locale) },
      { name: deptLabel, path: localizePath(`/collections/${deptSlug}`, locale) },
      { name: localized.title, path: localizePath(`/products/${product.slug}`, locale) },
    ]),
    buildProductJsonLd({ product, locale, storeConfig }),
    buildFaqJsonLd(productFaqs),
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={structuredData} />
      <StoreHeader />
      <main className="flex-1">
        <ProductDetailClient product={product} />

        {related.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-[var(--border)]">
            <h2 className="text-xl font-extrabold text-[var(--fg)] mb-6">
              {locale === "ar" ? "منتجات مشابهة قد تعجبك" : "Related Products You May Like"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
