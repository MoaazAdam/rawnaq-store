import type { Product, ProductImage } from "@prisma/client";
import { prisma } from "./db";
import { toEnglishSlugBase } from "./slug";

export interface ColorSwatch {
  name: string;
  hex?: string;
  imageUrl?: string;
}

export interface ProductDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  price: number;
  department: string;
  categoryType: string;
  inStock: boolean;
  sizingType: string;
  sizes: string[];
  sizePrices: Record<string, number>;
  colors: ColorSwatch[];
  maxOrderQuantity: number;
  isDemo: boolean;
  images: Array<{
    id: string;
    url: string;
    alt: string;
    sortOrder: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function serializeProduct(
  product: Product & { images: ProductImage[] }
): ProductDTO {
  const sortedImages = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    description: product.description,
    price: product.price,
    department: product.department,
    categoryType: product.categoryType,
    inStock: product.inStock,
    sizingType: product.sizingType,
    sizes: safeParseJson<string[]>(product.sizesJson, []),
    sizePrices: safeParseJson<Record<string, number>>(product.sizePricesJson, {}),
    colors: safeParseJson<ColorSwatch[]>(product.colorsJson, []),
    maxOrderQuantity: product.maxOrderQuantity ?? 5,
    isDemo: product.isDemo,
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
