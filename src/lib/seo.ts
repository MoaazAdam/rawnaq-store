import type { Metadata } from "next";
import type { PublicStoreConfig } from "./config";
import { DEPARTMENTS, type DepartmentKey } from "./constants";
import {
  DEPARTMENT_TRANSLATIONS,
  localizeProduct,
  translateArea,
  translateColor,
  type Locale,
} from "./i18n";
import { getProductUnitPrice, type ProductDTO } from "./products";

export const DEPARTMENT_SLUG_MAP: Record<DepartmentKey, string> = {
  MEN: "men",
  WOMEN: "women",
  KIDS: "kids",
  FURNISHINGS: "furnishings",
  FOOTWEAR: "footwear",
};

const SLUG_TO_DEPARTMENT: Record<string, DepartmentKey> = Object.fromEntries(
  Object.entries(DEPARTMENT_SLUG_MAP).map(([key, slug]) => [slug, key as DepartmentKey])
) as Record<string, DepartmentKey>;

export function getDepartmentSlug(department: string): string {
  return (
    DEPARTMENT_SLUG_MAP[department as DepartmentKey] ||
    department.toLowerCase().replace(/[^a-z0-9-]+/g, "-")
  );
}

export function getDepartmentFromSlug(slug: string): DepartmentKey | null {
  const normalized = slug.trim().toLowerCase();
  return SLUG_TO_DEPARTMENT[normalized] || null;
}

export function getSiteUrl(): string {
  const raw =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return raw.trim().replace(/\/+$/, "");
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return getSiteUrl();
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${getSiteUrl()}${normalized}`;
}

/**
 * Formats a public storefront path for the active locale.
 * Arabic (`ar`) uses root paths (`/`, `/products/...`); English (`en`) uses `/en/...`.
 */
export function localizePath(path: string, locale: Locale): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (
    normalized.startsWith("/admin") ||
    normalized.startsWith("/api") ||
    normalized.startsWith("/_next")
  ) {
    return normalized;
  }

  // Strip any existing /en or /ar prefix before applying target locale
  const stripped =
    normalized === "/en" || normalized === "/ar"
      ? "/"
      : normalized.startsWith("/en/") || normalized.startsWith("/ar/")
        ? normalized.slice(3)
        : normalized;

  if (locale === "ar") {
    return stripped;
  }
  return stripped === "/" ? "/en" : `/en${stripped}`;
}

export function buildAlternates(canonicalBasePath: string, locale: Locale): Metadata["alternates"] {
  const arUrl = toAbsoluteUrl(localizePath(canonicalBasePath, "ar"));
  const enUrl = toAbsoluteUrl(localizePath(canonicalBasePath, "en"));

  return {
    canonical: locale === "en" ? enUrl : arUrl,
    languages: {
      "ar-EG": arUrl,
      ar: arUrl,
      en: enUrl,
      "x-default": arUrl,
    },
  };
}

function toInternationalPhone(rawPhone: string): string | undefined {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return undefined;
  if (digits.startsWith("01") && digits.length === 11) {
    return `+2${digits}`;
  }
  return `+${digits}`;
}

export interface StoreFaqItem {
  question: string;
  answer: string;
}

export function getStoreFaqs(storeConfig: PublicStoreConfig, locale: Locale): StoreFaqItem[] {
  const isAr = locale === "ar";
  const areas = storeConfig.allowedDeliveryAreas
    .map((a) => translateArea(a, locale))
    .join(isAr ? "، " : ", ");
  const deptNames = DEPARTMENTS.map(
    (d) => DEPARTMENT_TRANSLATIONS[d.key]?.[locale]?.label || d.label
  ).join(isAr ? "، " : ", ");

  if (isAr) {
    return [
      {
        question: `ما الأقسام والمنتجات المتوفرة في متجر ${storeConfig.shortName}؟`,
        answer: `يوفر متجر ${storeConfig.storeName} تشكيلة منتقاة تشمل: ${deptNames}، بأسعار واضحة بالجنيه المصري (${storeConfig.currencyLabel}) ومقاسات وألوان متنوعة.`,
      },
      {
        question: "كيف يمكنني الاستلام من المحل أو طلب التوصيل وما هي الرسوم؟",
        answer: `يمكنك الحجز والاستلام مجاناً (0 ${storeConfig.currencyLabel}) من فرعنا في ${storeConfig.address}. كما يتوفر التوصيل المحلي برسوم ثابتة ${storeConfig.deliveryFeeEgp} ${storeConfig.currencyLabel} داخل: ${areas}.`,
      },
      {
        question: "هل يمكنني تعديل الطلب أو إلغاؤه بعد تأكيده؟",
        answer:
          "نعم، يمكنك تعديل اللون أو المقاس أو الكمية أو إلغاء الطلب مباشرة من صفحة «طلباتي» طالما كانت حالة الطلب «جديد» أو «جاهز للاستلام» أو «قيد التجهيز».",
      },
      {
        question: "ما مواعيد العمل وطرق التواصل المباشر؟",
        answer: `نستقبلكم ${storeConfig.hours}، ويمكنكم التواصل المباشر عبر واتساب على الرقم ${storeConfig.whatsapp}.`,
      },
    ];
  }

  return [
    {
      question: `What departments and products does ${storeConfig.shortName} offer?`,
      answer: `${storeConfig.storeName} offers a curated range across ${deptNames}, with transparent EGP pricing and detailed size and color options.`,
    },
    {
      question: "What are the pickup and delivery options and fees?",
      answer: `In-store pickup is free (0 EGP) at our Cairo branch (Nasr City, Main Shopping District). Local doorstep delivery is a flat ${storeConfig.deliveryFeeEgp} EGP within: ${areas}.`,
    },
    {
      question: "Can I edit or cancel my order after placing it?",
      answer:
        "Yes. From the My Orders page, you can edit item color, size, or quantity or cancel your order while its status is New, Ready for Pickup, or Preparing.",
    },
    {
      question: "What are the store opening hours and contact channels?",
      answer: `Our branch is open daily from 10:00 AM to 11:00 PM, and customer support is available on WhatsApp at ${storeConfig.whatsapp}.`,
    },
  ];
}

export function getProductFaqs(
  product: ProductDTO,
  storeConfig: PublicStoreConfig,
  locale: Locale
): StoreFaqItem[] {
  const isAr = locale === "ar";
  const localized = localizeProduct(product, locale);
  const areas = storeConfig.allowedDeliveryAreas
    .map((a) => translateArea(a, locale))
    .join(isAr ? "، " : ", ");
  const currency = isAr ? storeConfig.currencyLabel : "EGP";

  const sizePrices = Object.values(product.sizePrices || {}).filter(
    (v) => typeof v === "number" && Number.isFinite(v)
  );
  const minPrice = sizePrices.length > 0 ? Math.min(product.price, ...sizePrices) : product.price;
  const maxPrice = sizePrices.length > 0 ? Math.max(product.price, ...sizePrices) : product.price;
  const priceText =
    minPrice !== maxPrice
      ? isAr
        ? `من ${minPrice} إلى ${maxPrice} ${currency} حسب المقاس`
        : `from ${minPrice} to ${maxPrice} ${currency} depending on size`
      : `${minPrice} ${currency}`;

  const sizesText =
    product.sizes.length > 0
      ? product.sizes.join(isAr ? "، " : ", ")
      : isAr
        ? "مقاس موحد"
        : "One Size";

  const colorsText =
    product.colors.length > 0
      ? product.colors.map((c) => translateColor(c.name, locale)).join(isAr ? "، " : ", ")
      : isAr
        ? "حسب العرض"
        : "Standard finish";

  if (isAr) {
    return [
      {
        question: `ما المقاسات والألوان المتاحة لمنتج ${localized.title}؟`,
        answer: `يتوفر المنتج بالمقاسات التالية: ${sizesText}، والألوان: ${colorsText}. السعر: ${priceText}، وحالة التوفر الحالية: ${product.inStock ? "متوفر" : "غير متوفر حالياً"}.`,
      },
      {
        question: `ما خيارات الاستلام والتوصيل لمنتج ${localized.title}؟`,
        answer: `يمكنك حجز المنتج للاستلام المجاني من فرعنا، أو طلب التوصيل برسوم ثابتة ${storeConfig.deliveryFeeEgp} ${currency} داخل ${areas} (الحد الأقصى للطلب الواحد ${product.maxOrderQuantity} قطع).`,
      },
    ];
  }

  return [
    {
      question: `What sizes, colors, and price apply to ${localized.title}?`,
      answer: `Available sizes: ${sizesText}. Available colors: ${colorsText}. Price: ${priceText}. Current stock status: ${product.inStock ? "In Stock" : "Out of Stock"}.`,
    },
    {
      question: `How can I pick up or receive ${localized.title}?`,
      answer: `Reserve for free in-store pickup at our Nasr City branch, or choose flat-rate ${storeConfig.deliveryFeeEgp} ${currency} delivery in ${areas} (limit ${product.maxOrderQuantity} units per order).`,
    },
  ];
}

export function buildOrganizationJsonLd(storeConfig: PublicStoreConfig, locale: Locale) {
  const siteUrl = getSiteUrl();
  const isAr = locale === "ar";
  const telephone = toInternationalPhone(storeConfig.whatsapp);
  const sameAs = [storeConfig.facebookUrl, storeConfig.whatsappUrl].filter((u) =>
    /^https?:\/\//i.test(u)
  );

  return {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    "@id": `${siteUrl}/#organization`,
    name: storeConfig.storeName,
    alternateName: [storeConfig.shortName, "Rawnaq", "رَونق"],
    url: siteUrl,
    image: toAbsoluteUrl("/opengraph-image"),
    logo: toAbsoluteUrl("/icon"),
    description: isAr
      ? "متجر رَونق للأزياء الجاهزة (رجالي، حريمي، أطفال)، المفروشات القطنية الراقية، والأحذية مع حجز مجاني في المحل وتوصيل محلي داخل القاهرة."
      : "Rawnaq store for ready-to-wear fashion (Men, Women, Kids), Egyptian cotton bedding, and footwear with free in-store pickup and local Cairo delivery.",
    ...(telephone ? { telephone } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: isAr ? storeConfig.address : "Main Shopping District, Nasr City",
      addressLocality: isAr ? "مدينة نصر" : "Nasr City",
      addressRegion: isAr ? "القاهرة" : "Cairo",
      addressCountry: "EG",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "10:00",
        closes: "23:00",
      },
    ],
    areaServed: storeConfig.allowedDeliveryAreas.map((area) => ({
      "@type": "AdministrativeArea",
      name: translateArea(area, locale),
    })),
    currenciesAccepted: "EGP",
  };
}

export function buildWebsiteJsonLd(storeConfig: PublicStoreConfig, locale: Locale) {
  const siteUrl = getSiteUrl();
  const homeUrl = toAbsoluteUrl(localizePath("/", locale));
  const searchTarget = `${homeUrl}${homeUrl.endsWith("/") ? "" : "/"}?q={search_term_string}#catalog`;

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: storeConfig.storeName,
    inLanguage: locale === "ar" ? "ar-EG" : "en",
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: searchTarget,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildFaqJsonLd(faqs: StoreFaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildCollectionJsonLd({
  title,
  description,
  path,
  products,
  locale,
}: {
  title: string;
  description: string;
  path: string;
  products: ProductDTO[];
  locale: Locale;
}) {
  const pageUrl = toAbsoluteUrl(localizePath(path, locale));
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#collection`,
    url: pageUrl,
    name: title,
    description,
    inLanguage: locale === "ar" ? "ar-EG" : "en",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.slice(0, 24).map((product, index) => {
        const localized = localizeProduct(product, locale);
        return {
          "@type": "ListItem",
          position: index + 1,
          url: toAbsoluteUrl(localizePath(`/products/${product.slug}`, locale)),
          name: localized.title,
        };
      }),
    },
  };
}

export function buildProductJsonLd({
  product,
  locale,
  storeConfig,
}: {
  product: ProductDTO;
  locale: Locale;
  storeConfig: PublicStoreConfig;
}) {
  const siteUrl = getSiteUrl();
  const localized = localizeProduct(product, locale);
  const canonicalUrl = toAbsoluteUrl(localizePath(`/products/${product.slug}`, locale));
  const deptLabel = DEPARTMENT_TRANSLATIONS[product.department]?.[locale]?.label || product.department;
  const availability = product.inStock
    ? "https://schema.org/InStock"
    : "https://schema.org/OutOfStock";

  const images =
    product.images.length > 0
      ? product.images.map((img) => toAbsoluteUrl(img.url))
      : [toAbsoluteUrl("/images/placeholder-product.svg")];

  const allPrices = product.sizes.length
    ? product.sizes.map((s) => getProductUnitPrice(product, s))
    : [product.price];
  const uniquePrices = Array.from(new Set(allPrices.filter((p) => Number.isFinite(p) && p > 0)));
  const lowPrice = uniquePrices.length > 0 ? Math.min(...uniquePrices) : product.price;
  const highPrice = uniquePrices.length > 0 ? Math.max(...uniquePrices) : product.price;

  const shippingDetails = {
    "@type": "OfferShippingDetails",
    shippingRate: {
      "@type": "MonetaryAmount",
      value: storeConfig.deliveryFeeEgp,
      currency: "EGP",
    },
    shippingDestination: {
      "@type": "DefinedRegion",
      addressCountry: "EG",
      addressRegion: locale === "ar" ? "القاهرة" : "Cairo",
    },
  };

  const offer =
    uniquePrices.length > 1
      ? {
          "@type": "AggregateOffer",
          url: canonicalUrl,
          priceCurrency: "EGP",
          lowPrice,
          highPrice,
          offerCount: uniquePrices.length,
          availability,
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": `${siteUrl}/#organization` },
        }
      : {
          "@type": "Offer",
          url: canonicalUrl,
          priceCurrency: "EGP",
          price: lowPrice,
          availability,
          itemCondition: "https://schema.org/NewCondition",
          shippingDetails,
          seller: { "@id": `${siteUrl}/#organization` },
        };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${canonicalUrl}#product`,
    name: localized.title,
    description: localized.description,
    sku: product.slug,
    mpn: product.id,
    url: canonicalUrl,
    image: images,
    category: `${deptLabel} > ${localized.categoryType}`,
    brand: {
      "@type": "Brand",
      name: storeConfig.shortName,
    },
    ...(product.colors.length > 0
      ? { color: product.colors.map((c) => translateColor(c.name, locale)) }
      : {}),
    ...(product.sizes.length > 0 ? { size: product.sizes } : {}),
    offers: offer,
  };
}
