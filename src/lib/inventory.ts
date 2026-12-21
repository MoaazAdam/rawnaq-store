import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

type DbClient = Prisma.TransactionClient | typeof prisma;

export interface VariantStockLine {
  productId: string;
  size: string;
  color: string;
  quantity: number;
}

/**
 * Computes discount percentage when compareAtPrice > price.
 */
export function getDiscountPercent(price: number, compareAtPrice?: number | null): number {
  if (!compareAtPrice || compareAtPrice <= price || price <= 0) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

/**
 * Synchronizes Product.inStock based on its ProductVariant rows (when variants exist).
 */
export async function syncProductInStockFromVariants(
  productId: string,
  db: DbClient = prisma
): Promise<boolean> {
  const variants = await db.productVariant.findMany({
    where: { productId },
    select: { stockQuantity: true },
  });
  if (variants.length === 0) {
    const prod = await db.product.findUnique({
      where: { id: productId },
      select: { inStock: true },
    });
    return prod?.inStock ?? false;
  }
  const hasStock = variants.some((v) => v.stockQuantity > 0);
  await db.product.update({
    where: { id: productId },
    data: { inStock: hasStock },
  });
  return hasStock;
}

/**
 * Decrements variant stock inside a transaction. Fails if requested quantity exceeds stock.
 */
export async function decrementVariantStock(
  items: VariantStockLine[],
  tx: Prisma.TransactionClient
): Promise<{ ok: true } | { ok: false; errorAr: string; errorEn: string }> {
  const affectedProductIds = new Set<string>();

  for (const item of items) {
    const size = item.size || "";
    const color = item.color || "";
    const variant = await tx.productVariant.findUnique({
      where: {
        productId_size_color: {
          productId: item.productId,
          size,
          color,
        },
      },
    });

    if (!variant) {
      // No variant matrix row defined for this product/combo; skip strict variant decrement
      continue;
    }

    const updated = await tx.productVariant.updateMany({
      where: {
        id: variant.id,
        stockQuantity: { gte: item.quantity },
      },
      data: {
        stockQuantity: { decrement: item.quantity },
      },
    });

    if (updated.count === 0) {
      return {
        ok: false,
        errorAr: `الكمية المطلوبة غير متوفرة حالياً${size || color ? ` (${[size, color].filter(Boolean).join(" / ")})` : ""}`,
        errorEn: `Requested quantity is currently out of stock${size || color ? ` (${[size, color].filter(Boolean).join(" / ")})` : ""}`,
      };
    }

    affectedProductIds.add(item.productId);
  }

  for (const productId of affectedProductIds) {
    await syncProductInStockFromVariants(productId, tx);
  }

  return { ok: true };
}

/**
 * Restores variant stock inside a transaction (on order cancel, payment fail, or approved return restock).
 */
export async function restoreVariantStock(
  items: VariantStockLine[],
  tx: Prisma.TransactionClient
): Promise<void> {
  const affectedProductIds = new Set<string>();

  for (const item of items) {
    if (!item.productId || item.quantity <= 0) continue;
    const size = item.size || "";
    const color = item.color || "";
    const updated = await tx.productVariant.updateMany({
      where: {
        productId: item.productId,
        size,
        color,
      },
      data: {
        stockQuantity: { increment: item.quantity },
      },
    });
    if (updated.count > 0) {
      affectedProductIds.add(item.productId);
    }
  }

  for (const productId of affectedProductIds) {
    await syncProductInStockFromVariants(productId, tx);
  }
}
