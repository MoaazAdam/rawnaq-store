import { prisma } from "@/lib/db";
import { serializeProduct } from "@/lib/products";
import { ProductsManager } from "@/components/admin/ProductsManager";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const dbProducts = await prisma.product.findMany({
    include: { images: { orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "desc" },
  });

  return <ProductsManager initialProducts={dbProducts.map(serializeProduct)} />;
}
