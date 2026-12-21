import { describe, it, expect, afterEach } from "vitest";
import { getPublicStoreConfig } from "../src/lib/config";
import type { ProductDTO } from "../src/lib/products";
import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildProductJsonLd,
  buildWebsiteJsonLd,
  getDepartmentFromSlug,
  getDepartmentSlug,
  getSiteUrl,
  getStoreFaqs,
  localizePath,
  toAbsoluteUrl,
} from "../src/lib/seo";
import { optimizeImageUrl, PRODUCT_IMAGE_FALLBACK } from "../src/lib/media";
import robots from "../src/app/robots";

const ORIGINAL_APP_URL = process.env.APP_URL;

afterEach(() => {
  if (ORIGINAL_APP_URL === undefined) {
    delete process.env.APP_URL;
  } else {
    process.env.APP_URL = ORIGINAL_APP_URL;
  }
});

const sampleProduct: ProductDTO = {
  id: "prod_1",
  slug: "mens-egyptian-cotton-shirt-classic",
  title: "قميص قطن مصري فاخر",
  description: "قميص رجالي من القطن المصري طويل التيلة.",
  price: 580,
  compareAtPrice: null,
  department: "MEN",
  categoryType: "قميص",
  inStock: true,
  sizingType: "LETTERS",
  sizes: ["M", "L", "XL"],
  sizePrices: {},
  sizeCompareAtPrices: {},
  colors: [{ name: "أبيض ناصع", hex: "#F5F5F4" }],
  maxOrderQuantity: 5,
  isDemo: true,
  variants: [],
  images: [
    {
      id: "img_1",
      url: "https://res.cloudinary.com/demo/image/upload/v1/rawnaq/shirt.jpg",
      alt: "قميص قطن مصري",
      sortOrder: 0,
    },
  ],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const tieredPriceProduct: ProductDTO = {
  ...sampleProduct,
  id: "prod_2",
  slug: "luxury-hotel-duvet-quilt",
  department: "FURNISHINGS",
  categoryType: "طقم لحاف",
  price: 2450,
  sizes: ["King 240×260", "Kids 180×220"],
  sizePrices: { "King 240×260": 2450, "Kids 180×220": 1850 },
  inStock: false,
};

describe("SEO Routing, Canonical & Hreflang Helpers", () => {
  it("resolves normalized site URL and absolute URLs from APP_URL", () => {
    process.env.APP_URL = "https://rawnaq-store.vercel.app/";
    expect(getSiteUrl()).toBe("https://rawnaq-store.vercel.app");
    expect(toAbsoluteUrl("/products/test")).toBe(
      "https://rawnaq-store.vercel.app/products/test"
    );
    expect(toAbsoluteUrl("https://cdn.example.com/a.jpg")).toBe(
      "https://cdn.example.com/a.jpg"
    );
  });

  it("localizes public paths cleanly without prefixing /admin or /api", () => {
    expect(localizePath("/", "ar")).toBe("/");
    expect(localizePath("/", "en")).toBe("/en");
    expect(localizePath("/en/products/shirt", "ar")).toBe("/products/shirt");
    expect(localizePath("/products/shirt", "en")).toBe("/en/products/shirt");
    expect(localizePath("/admin/products", "en")).toBe("/admin/products");
    expect(localizePath("/api/media/1.jpg", "en")).toBe("/api/media/1.jpg");
  });

  it("builds valid canonical and hreflang alternates", () => {
    process.env.APP_URL = "https://rawnaq-store.vercel.app";
    const arAlt = buildAlternates("/products/shirt", "ar");
    const enAlt = buildAlternates("/products/shirt", "en");

    expect(arAlt?.canonical).toBe("https://rawnaq-store.vercel.app/products/shirt");
    expect(enAlt?.canonical).toBe("https://rawnaq-store.vercel.app/en/products/shirt");
    expect(arAlt?.languages).toEqual({
      "ar-EG": "https://rawnaq-store.vercel.app/products/shirt",
      ar: "https://rawnaq-store.vercel.app/products/shirt",
      en: "https://rawnaq-store.vercel.app/en/products/shirt",
      "x-default": "https://rawnaq-store.vercel.app/products/shirt",
    });
  });

  it("maps departments to clean slugs symmetrically", () => {
    expect(getDepartmentSlug("FURNISHINGS")).toBe("furnishings");
    expect(getDepartmentFromSlug("furnishings")).toBe("FURNISHINGS");
    expect(getDepartmentFromSlug("MEN")).toBe("MEN");
    expect(getDepartmentFromSlug("unknown-dept")).toBeNull();
  });
});

describe("Schema.org Structured Data & GEO FAQs", () => {
  it("builds ClothingStore and WebSite JSON-LD with real store config", () => {
    process.env.APP_URL = "https://rawnaq-store.vercel.app";
    const storeConfig = getPublicStoreConfig();

    const org = buildOrganizationJsonLd(storeConfig, "en");
    expect(org["@type"]).toBe("ClothingStore");
    expect(org.currenciesAccepted).toBe("EGP");
    expect(org.address.addressCountry).toBe("EG");

    const site = buildWebsiteJsonLd(storeConfig, "en");
    expect(site["@type"]).toBe("WebSite");
    expect(site.potentialAction.target.urlTemplate).toContain("?q={search_term_string}");
  });

  it("builds Product JSON-LD with Offer vs AggregateOffer and no fake ratings", () => {
    process.env.APP_URL = "https://rawnaq-store.vercel.app";
    const storeConfig = getPublicStoreConfig();

    const single = buildProductJsonLd({
      product: sampleProduct,
      locale: "en",
      storeConfig,
    });
    expect(single["@type"]).toBe("Product");
    expect((single as Record<string, unknown>).aggregateRating).toBeUndefined();
    expect(single.offers["@type"]).toBe("Offer");
    expect((single.offers as { price: number }).price).toBe(580);
    expect(single.offers.availability).toBe("https://schema.org/InStock");

    const tiered = buildProductJsonLd({
      product: tieredPriceProduct,
      locale: "en",
      storeConfig,
    });
    expect(tiered.offers["@type"]).toBe("AggregateOffer");
    expect((tiered.offers as { lowPrice: number }).lowPrice).toBe(1850);
    expect((tiered.offers as { highPrice: number }).highPrice).toBe(2450);
    expect(tiered.offers.availability).toBe("https://schema.org/OutOfStock");
  });

  it("builds CollectionPage, BreadcrumbList, and FAQPage JSON-LD", () => {
    process.env.APP_URL = "https://rawnaq-store.vercel.app";
    const storeConfig = getPublicStoreConfig();

    const collection = buildCollectionJsonLd({
      title: "Men's Wear",
      description: "Shirts and chinos",
      path: "/collections/men",
      products: [sampleProduct],
      locale: "en",
    });
    expect(collection["@type"]).toBe("CollectionPage");
    expect(collection.mainEntity.numberOfItems).toBe(1);

    const crumbs = buildBreadcrumbJsonLd([
      { name: "Home", path: "/en" },
      { name: "Men's Wear", path: "/en/collections/men" },
    ]);
    expect(crumbs.itemListElement).toHaveLength(2);

    const faqs = getStoreFaqs(storeConfig, "en");
    const faqJsonLd = buildFaqJsonLd(faqs);
    expect(faqJsonLd["@type"]).toBe("FAQPage");
    expect(faqJsonLd.mainEntity.length).toBeGreaterThanOrEqual(4);
  });
});

describe("Media Optimization & Robots Directives", () => {
  it("optimizes Cloudinary URLs and leaves local media URLs untouched", () => {
    expect(optimizeImageUrl(undefined)).toBe(PRODUCT_IMAGE_FALLBACK);
    expect(optimizeImageUrl("/api/media/products/test.jpg", 700)).toBe(
      "/api/media/products/test.jpg"
    );
    expect(
      optimizeImageUrl(
        "https://res.cloudinary.com/e1pgpnsf/image/upload/v1795/rawnaq/a.jpg",
        700
      )
    ).toBe(
      "https://res.cloudinary.com/e1pgpnsf/image/upload/f_auto,q_auto,w_700,c_limit/v1795/rawnaq/a.jpg"
    );
    expect(
      optimizeImageUrl(
        "https://res.cloudinary.com/e1pgpnsf/image/upload/f_auto,q_auto/v1795/rawnaq/a.jpg",
        700
      )
    ).toBe(
      "https://res.cloudinary.com/e1pgpnsf/image/upload/f_auto,q_auto/v1795/rawnaq/a.jpg"
    );
  });

  it("allows AI retrieval bots on public routes and disallows admin/auth/checkout", () => {
    process.env.APP_URL = "https://rawnaq-store.vercel.app";
    const rules = robots();
    expect(rules.sitemap).toBe("https://rawnaq-store.vercel.app/sitemap.xml");

    const aiRule = Array.isArray(rules.rules) ? rules.rules[1] : rules.rules;
    expect(aiRule.userAgent).toEqual(
      expect.arrayContaining([
        "Googlebot",
        "Bingbot",
        "OAI-SearchBot",
        "GPTBot",
        "PerplexityBot",
        "Google-Extended",
      ])
    );
    expect(aiRule.allow).toEqual(expect.arrayContaining(["/", "/en", "/products/", "/api/media/"]));
    expect(aiRule.disallow).toEqual(
      expect.arrayContaining(["/admin", "/checkout", "/orders", "/api/admin/", "/api/auth/"])
    );
  });
});
