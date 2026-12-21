import { prisma } from "@/lib/db";
import { requireAdminPageSession } from "@/lib/security/auth";
import { serializeProduct } from "@/lib/products";
import { ProductsManager } from "@/components/admin/ProductsManager";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdminPageSession(["SUPER_ADMIN", "INVENTORY_MANAGER"]);

  const dbProducts = await prisma.product.findMany({
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return <ProductsManager initialProducts={dbProducts.map((p) => serializeProduct(p))} />;
}
