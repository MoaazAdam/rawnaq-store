import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { loadProductStatsMap, serializeProduct } from "@/lib/products";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const department = searchParams.get("department")?.trim();
  const category = searchParams.get("category")?.trim();
  const availability = searchParams.get("availability")?.trim();
  const q = searchParams.get("q")?.trim();

  const where: Record<string, unknown> = {};
  if (department && department !== "ALL") {
    where.department = department;
  }
  if (category && category !== "ALL") {
    where.categoryType = category;
  }
  if (availability === "in_stock") {
    where.inStock = true;
  } else if (availability === "out_of_stock") {
    where.inStock = false;
  }
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { categoryType: { contains: q } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
    },
    orderBy: [{ inStock: "desc" }, { createdAt: "desc" }],
  });

  const statsMap = await loadProductStatsMap(products.map((p) => p.id));

  return NextResponse.json({
    products: products.map((p) => serializeProduct(p, statsMap.get(p.id))),
  });
}
