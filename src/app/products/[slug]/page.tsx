import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { serializeProduct } from "@/lib/products";
import { getServerLocale } from "@/lib/i18n-server";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
import { ProductCard } from "@/components/store/ProductCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const product = await prisma.product.findFirst({
    where: { OR: [{ slug: decoded }, { id: decoded }] },
    select: { title: true, description: true },
  });

  if (!product) {
    return { title: "المنتج غير موجود" };
  }
  return {
    title: product.title,
    description: product.description.slice(0, 155),
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);

  const dbProduct = await prisma.product.findFirst({
    where: { OR: [{ slug: decoded }, { id: decoded }] },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });

  if (!dbProduct) {
    notFound();
  }

  const product = serializeProduct(dbProduct);

  const relatedDb = await prisma.product.findMany({
    where: {
      department: dbProduct.department,
      id: { not: dbProduct.id },
    },
    include: { images: { orderBy: { sortOrder: "asc" } } },
    take: 4,
    orderBy: { createdAt: "desc" },
  });

  const related = relatedDb.map(serializeProduct);
  const locale = await getServerLocale();

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1">
        <ProductDetailClient product={product} />

        {related.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-[var(--border)]">
            <h2 className="text-xl font-extrabold text-[var(--fg)] mb-6">
              {locale === "ar" ? "منتجات مشابهة قد تعجبك" : "Related Products You May Like"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
