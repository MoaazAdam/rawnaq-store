import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serializeProduct } from "@/lib/products";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const decodedSlug = decodeURIComponent(slug);

  const product = await prisma.product.findFirst({
    where: {
      OR: [{ slug: decodedSlug }, { id: decodedSlug }],
    },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });

  if (!product) {
    return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
  }

  return NextResponse.json({ product: serializeProduct(product) });
}
