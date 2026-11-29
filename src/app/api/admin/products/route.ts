import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/security/auth";
import { productInputSchema, verifySameOrigin } from "@/lib/security/validation";
import { generateUniqueProductSlug, serializeProduct } from "@/lib/products";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const products = await prisma.product.findMany({
    include: { images: { orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products: products.map(serializeProduct) });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "صيغة البيانات غير صالحة" }, { status: 400 });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "يرجى مراجعة بيانات المنتج" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const uniqueSizes = Array.from(new Set(data.sizes));
  const cleanSizePrices: Record<string, number> = {};
  for (const s of uniqueSizes) {
    if (typeof data.sizePrices[s] === "number") {
      cleanSizePrices[s] = data.sizePrices[s];
    }
  }
  const sizePriceValues = Object.values(cleanSizePrices);
  const effectivePrice =
    sizePriceValues.length > 0 ? Math.min(...sizePriceValues) : data.price;
  const slug = await generateUniqueProductSlug(data.title);

  const created = await prisma.product.create({
    data: {
      slug,
      title: data.title,
      description: data.description,
      price: effectivePrice,
      department: data.department,
      categoryType: data.categoryType,
      inStock: data.inStock,
      sizingType: data.sizingType,
      sizesJson: JSON.stringify(uniqueSizes),
      sizePricesJson: JSON.stringify(cleanSizePrices),
      colorsJson: JSON.stringify(data.colors),
      maxOrderQuantity: data.maxOrderQuantity,
      isDemo: false,
      images: {
        create: data.images.map((img, idx) => ({
          url: img.url,
          alt: img.alt || data.title,
          sortOrder: idx,
        })),
      },
    },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });

  return NextResponse.json({ product: serializeProduct(created) }, { status: 201 });
}
