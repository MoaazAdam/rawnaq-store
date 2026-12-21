import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { loadProductStatsMap, serializeProduct } from "@/lib/products";
import { getPublicStoreConfig } from "@/lib/config";
import { getServerLocale } from "@/lib/i18n-server";
import { DEPARTMENT_TRANSLATIONS, getCurrencyLabel, translateArea } from "@/lib/i18n";
import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  getDepartmentFromSlug,
  getDepartmentSlug,
  localizePath,
  toAbsoluteUrl,
} from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { CatalogBrowser } from "@/components/store/CatalogBrowser";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ department: string }>;
}): Promise<Metadata> {
  const { department } = await params;
  const deptKey = getDepartmentFromSlug(department);
  const locale = await getServerLocale();
  const isAr = locale === "ar";

  if (!deptKey) {
    return {
      title: isAr ? "القسم غير موجود" : "Department Not Found",
      robots: { index: false, follow: false },
    };
  }

  const deptText = DEPARTMENT_TRANSLATIONS[deptKey][locale];
  const canonicalPath = `/collections/${getDepartmentSlug(deptKey)}`;
  const description = isAr
    ? `${deptText.label} من متجر رَونق — ${deptText.description}. استلام مجاني من فرع مدينة نصر أو توصيل محلي.`
    : `${deptText.label} at Rawnaq — ${deptText.description}. Free in-store pickup in Nasr City or local Cairo delivery.`;

  return {
    title: deptText.label,
    description,
    alternates: buildAlternates(canonicalPath, locale),
    openGraph: {
      title: deptText.label,
      description,
      url: toAbsoluteUrl(localizePath(canonicalPath, locale)),
      type: "website",
      locale: isAr ? "ar_EG" : "en_US",
      alternateLocale: isAr ? ["en_US"] : ["ar_EG"],
    },
    twitter: {
      card: "summary_large_image",
      title: deptText.label,
      description,
    },
  };
}

export default async function DepartmentCollectionPage({
  params,
}: {
  params: Promise<{ department: string }>;
}) {
  const { department } = await params;
  const deptKey = getDepartmentFromSlug(department);
  if (!deptKey) {
    notFound();
  }

  const locale = await getServerLocale();
  const isRtl = locale === "ar";
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const storeConfig = getPublicStoreConfig();
  const deptText = DEPARTMENT_TRANSLATIONS[deptKey][locale];
  const canonicalPath = `/collections/${getDepartmentSlug(deptKey)}`;

  const dbProducts = await prisma.product.findMany({
    where: { department: deptKey },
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
  const currency = getCurrencyLabel(locale, storeConfig.currencyLabel);

  const structuredData = [
    buildBreadcrumbJsonLd([
      { name: isRtl ? "الرئيسية" : "Home", path: localizePath("/", locale) },
      { name: deptText.label, path: localizePath(canonicalPath, locale) },
    ]),
    buildCollectionJsonLd({
      title: deptText.label,
      description: deptText.description,
      path: canonicalPath,
      products,
      locale,
    }),
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLd data={structuredData} />
      <StoreHeader />

      <main className="flex-1">
        <section className="border-b border-[var(--border)] bg-[var(--bg-elevated)]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-4">
            <nav aria-label={isRtl ? "مسار التنقل" : "Breadcrumb"}>
              <ol className="flex items-center gap-2 text-xs sm:text-sm text-[var(--fg-muted)]">
                <li>
                  <Link
                    href={localizePath("/", locale)}
                    className="inline-flex items-center gap-1 hover:text-[var(--fg)]"
                  >
                    <BackArrow className="w-4 h-4" />
                    <span>{isRtl ? "الرئيسية" : "Home"}</span>
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-[var(--fg)] font-semibold">
                  {deptText.label}
                </li>
              </ol>
            </nav>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--fg)]">
              {deptText.label}
            </h1>
            <p className="text-sm sm:text-base text-[var(--fg-muted)] max-w-2xl leading-relaxed">
              {deptText.description}.{" "}
              {isRtl
                ? `متاح للاستلام المجاني من فرع مدينة نصر أو التوصيل (${storeConfig.deliveryFeeEgp} ${currency}) داخل ${areas}.`
                : `Available for free Nasr City pickup or ${storeConfig.deliveryFeeEgp} ${currency} delivery in ${areas}.`}
            </p>
          </div>
        </section>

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
          <CatalogBrowser initialProducts={products} lockedDepartment={deptKey} />
        </Suspense>
      </main>

      <StoreFooter />
    </div>
  );
}
