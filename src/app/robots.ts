import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

const DISALLOWED_PATHS = [
  "/admin",
  "/admin/",
  "/en/admin",
  "/en/admin/",
  "/checkout",
  "/en/checkout",
  "/orders",
  "/en/orders",
  "/track",
  "/en/track",
  "/wishlist",
  "/en/wishlist",
  "/api/admin/",
  "/api/auth/",
  "/api/orders/",
];

const ALLOWED_PATHS = [
  "/",
  "/en",
  "/products/",
  "/en/products/",
  "/collections/",
  "/en/collections/",
  "/about",
  "/en/about",
  "/contact",
  "/en/contact",
  "/policies/",
  "/en/policies/",
  "/llms.txt",
  "/api/media/",
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ALLOWED_PATHS,
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "GPTBot",
          "PerplexityBot",
          "Google-Extended",
          "ClaudeBot",
          "Applebot-Extended",
        ],
        allow: ALLOWED_PATHS,
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
