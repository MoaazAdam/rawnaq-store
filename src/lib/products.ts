import type { Product, ProductImage, ProductVariant } from "@prisma/client";
import { prisma } from "./db";
import { toEnglishSlugBase } from "./slug";

export interface ColorSwatch {
  name: string;
  hex?: string;
  imageUrl?: string;
}

export interface ProductVariantDTO {
  id: string;
  size: string;
  color: string;
  sku: string | null;
  stockQuantity: number;
  lowStockThreshold: number;
}

export interface ProductDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  department: string;
  categoryType: string;
  inStock: boolean;
  sizingType: string;
  sizes: string[];
  sizePrices: Record<string, number>;
  sizeCompareAtPrices: Record<string, number>;
  colors: ColorSwatch[];
  maxOrderQuantity: number;
  isDemo: boolean;
  variants: ProductVariantDTO[];
  soldCount?: number;
  averageRating?: number;
  reviewCount?: number;
  images: Array<{
    id: string;
    url: string;
    alt: string;
    sortOrder: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function serializeProduct(
  product: Product & {
    images: ProductImage[];
    variants?: ProductVariant[];
  },
  stats?: {
    soldCount?: number;
    averageRating?: number;
    reviewCount?: number;
  }
): ProductDTO {
  const sortedImages = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    description: product.description,
    price: product.price,
    compareAtPrice: product.compareAtPrice ?? null,
    department: product.department,
    categoryType: product.categoryType,
    inStock: product.inStock,
    sizingType: product.sizingType,
    sizes: safeParseJson<string[]>(product.sizesJson, []),
    sizePrices: safeParseJson<Record<string, number>>(product.sizePricesJson, {}),
    sizeCompareAtPrices: safeParseJson<Record<string, number>>(product.sizeCompareAtPricesJson, {}),
    colors: safeParseJson<ColorSwatch[]>(product.colorsJson, []),
    maxOrderQuantity: product.maxOrderQuantity ?? 5,
    isDemo: product.isDemo,
    variants: (product.variants ?? []).map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      sku: v.sku ?? null,
      stockQuantity: v.stockQuantity,
      lowStockThreshold: v.lowStockThreshold,
    })),
    soldCount: stats?.soldCount ?? 0,
    averageRating: stats?.averageRating ?? 0,
    reviewCount: stats?.reviewCount ?? 0,
    images: sortedImages.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt || product.title,
      sortOrder: img.sortOrder,
    })),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function getProductUnitPrice(
  product: Pick<ProductDTO, "price" | "sizePrices">,
  selectedSize?: string
): number {
  if (selectedSize && product.sizePrices && typeof product.sizePrices[selectedSize] === "number") {
    return product.sizePrices[selectedSize];
  }
  return product.price;
}

export function getProductCompareAtPrice(
  product: Pick<ProductDTO, "compareAtPrice" | "sizeCompareAtPrices">,
  selectedSize?: string
): number | null {
  if (
    selectedSize &&
    product.sizeCompareAtPrices &&
    typeof product.sizeCompareAtPrices[selectedSize] === "number" &&
    product.sizeCompareAtPrices[selectedSize] > 0
  ) {
    return product.sizeCompareAtPrices[selectedSize];
  }
  return product.compareAtPrice && product.compareAtPrice > 0 ? product.compareAtPrice : null;
}

export function createProductSlug(title: string): string {
  return toEnglishSlugBase(title) || "item";
}

export async function generateUniqueProductSlug(
  title: string,
  excludeProductId?: string
): Promise<string> {
  const base = createProductSlug(title);
  const existing = await prisma.product.findMany({
    where: {
      slug: { startsWith: base },
      ...(excludeProductId ? { id: { not: excludeProductId } } : {}),
    },
    select: { slug: true },
  });

  const used = new Set(existing.map((p) => p.slug));
  if (!used.has(base)) return base;

  let counter = 2;
  while (used.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export async function loadProductStatsMap(productIds: string[]): Promise<
  Map<string, { soldCount: number; averageRating: number; reviewCount: number }>
> {
  const map = new Map<string, { soldCount: number; averageRating: number; reviewCount: number }>();
  if (productIds.length === 0) return map;

  const soldAgg = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: {
      productId: { in: productIds },
      order: { status: { not: "CANCELLED" } },
    },
    _sum: { quantity: true },
  });

  for (const row of soldAgg) {
    if (!row.productId) continue;
    map.set(row.productId, {
      soldCount: row._sum.quantity ?? 0,
      averageRating: 0,
      reviewCount: 0,
    });
  }

  return map;
}
