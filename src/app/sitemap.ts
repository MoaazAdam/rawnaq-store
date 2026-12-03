import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { DEPARTMENTS } from "@/lib/constants";
import { getDepartmentSlug, localizePath, toAbsoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  // Homepages (AR + EN)
  const homeAr = toAbsoluteUrl(localizePath("/", "ar"));
  const homeEn = toAbsoluteUrl(localizePath("/", "en"));
  entries.push(
    {
      url: homeAr,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
      alternates: { languages: { ar: homeAr, en: homeEn } },
    },
    {
      url: homeEn,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
      alternates: { languages: { ar: homeAr, en: homeEn } },
    }
  );

  // Department collection pages (AR + EN)
  for (const dept of DEPARTMENTS) {
    const slug = getDepartmentSlug(dept.key);
    const basePath = `/collections/${slug}`;
    const arUrl = toAbsoluteUrl(localizePath(basePath, "ar"));
    const enUrl = toAbsoluteUrl(localizePath(basePath, "en"));

    entries.push(
      {
        url: arUrl,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.85,
        alternates: { languages: { ar: arUrl, en: enUrl } },
      },
      {
        url: enUrl,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.8,
        alternates: { languages: { ar: arUrl, en: enUrl } },
      }
    );
  }

  // Product detail pages (AR + EN)
  try {
    const products = await prisma.product.findMany({
      select: {
        slug: true,
        updatedAt: true,
        images: {
          orderBy: { sortOrder: "asc" },
          select: { url: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    for (const product of products) {
      const basePath = `/products/${product.slug}`;
      const arUrl = toAbsoluteUrl(localizePath(basePath, "ar"));
      const enUrl = toAbsoluteUrl(localizePath(basePath, "en"));
      const images = product.images.map((img) => toAbsoluteUrl(img.url));

      entries.push(
        {
          url: arUrl,
          lastModified: product.updatedAt,
          changeFrequency: "weekly",
          priority: 0.8,
          ...(images.length > 0 ? { images } : {}),
          alternates: { languages: { ar: arUrl, en: enUrl } },
        },
        {
          url: enUrl,
          lastModified: product.updatedAt,
          changeFrequency: "weekly",
          priority: 0.75,
          ...(images.length > 0 ? { images } : {}),
          alternates: { languages: { ar: arUrl, en: enUrl } },
        }
      );
    }
  } catch {
    // Gracefully return static/collection routes if database is unavailable
  }

  return entries;
}
