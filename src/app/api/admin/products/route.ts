import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { productInputSchema, verifySameOrigin } from "@/lib/security/validation";
import { generateUniqueProductSlug, serializeProduct } from "@/lib/products";

export async function GET() {
  const auth = await requireAdminRole(["SUPER_ADMIN", "INVENTORY_MANAGER"]);
  if (auth.error) return auth.error;

  const products = await prisma.product.findMany({
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products: products.map((p) => serializeProduct(p)) });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const auth = await requireAdminRole(["SUPER_ADMIN", "INVENTORY_MANAGER"]);
  if (auth.error) return auth.error;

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
  const cleanSizeCompare: Record<string, number> = {};
  for (const s of uniqueSizes) {
    if (typeof data.sizePrices[s] === "number") {
      cleanSizePrices[s] = data.sizePrices[s];
    }
    if (typeof data.sizeCompareAtPrices[s] === "number") {
      cleanSizeCompare[s] = data.sizeCompareAtPrices[s];
    }
  }
  const sizePriceValues = Object.values(cleanSizePrices);
  const effectivePrice =
    sizePriceValues.length > 0 ? Math.min(...sizePriceValues) : data.price;
  const slug = await generateUniqueProductSlug(data.title);

  // Build variant rows from input or default matrix
  const sizes = uniqueSizes.length > 0 ? uniqueSizes : [""];
  const colors = data.colors.length > 0 ? data.colors.map((c) => c.name) : [""];
  const incomingVariants = new Map(
    (data.variants || []).map((v) => [`${v.size}::${v.color}`, v])
  );
  const variantsToCreate = sizes.flatMap((size) =>
    colors.map((color) => {
      const match = incomingVariants.get(`${size}::${color}`);
      return {
        size,
        color,
        sku: match?.sku ?? null,
        stockQuantity: match?.stockQuantity ?? 10,
        lowStockThreshold: match?.lowStockThreshold ?? 3,
      };
    })
  );

  const created = await prisma.product.create({
    data: {
      slug,
      title: data.title,
      description: data.description,
      price: effectivePrice,
      compareAtPrice: data.compareAtPrice ?? null,
      department: data.department,
      categoryType: data.categoryType,
      inStock: data.inStock,
      sizingType: data.sizingType,
      sizesJson: JSON.stringify(uniqueSizes),
      sizePricesJson: JSON.stringify(cleanSizePrices),
      sizeCompareAtPricesJson: JSON.stringify(cleanSizeCompare),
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
      variants: {
        create: variantsToCreate,
      },
    },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
    },
  });

  await logAuditEvent({
    session: auth.session,
    action: "PRODUCT_CREATED",
    entityType: "Product",
    entityId: created.id,
    summary: `Created product "${created.title}" (${created.department})`,
    metadata: { price: created.price, compareAtPrice: created.compareAtPrice },
  });

  return NextResponse.json({ product: serializeProduct(created) }, { status: 201 });
}
