import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { productInputSchema, verifySameOrigin } from "@/lib/security/validation";
import { generateUniqueProductSlug, serializeProduct } from "@/lib/products";
import { getStorageAdapter } from "@/lib/storage";

const quickToggleSchema = z.object({
  inStock: z.boolean(),
});

async function deleteUnreferencedUrls(urls: string[]) {
  if (urls.length === 0) return;
  const stillReferenced = await prisma.productImage.findMany({
    where: { url: { in: urls } },
    select: { url: true },
  });
  const keepSet = new Set(stillReferenced.map((r) => r.url));
  const removable = urls.filter((url) => !keepSet.has(url));
  if (removable.length > 0) {
    await getStorageAdapter().deleteByUrls(removable);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const auth = await requireAdminRole(["SUPER_ADMIN", "INVENTORY_MANAGER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { images: true, variants: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "صيغة البيانات غير صالحة" }, { status: 400 });
  }

  if (Object.keys(body).length === 1 && typeof body.inStock === "boolean") {
    const toggle = quickToggleSchema.parse(body);
    const updated = await prisma.product.update({
      where: { id },
      data: { inStock: toggle.inStock },
      include: { images: { orderBy: { sortOrder: "asc" } }, variants: true },
    });
    await logAuditEvent({
      session: auth.session,
      action: "PRODUCT_STOCK_TOGGLED",
      entityType: "Product",
      entityId: id,
      summary: `Set "${updated.title}" inStock=${toggle.inStock}`,
    });
    return NextResponse.json({ product: serializeProduct(updated) });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات المنتج غير صالحة" },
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
  const oldUrls = existing.images.map((img) => img.url);
  const newUrlSet = new Set(data.images.map((img) => img.url));
  const removedUrls = oldUrls.filter((url) => !newUrlSet.has(url));

  const hasNonAsciiSlug = /[^\x00-\x7F]/.test(existing.slug);
  const upgradedSlug = hasNonAsciiSlug
    ? await generateUniqueProductSlug(data.title, id)
    : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    const prod = await tx.product.update({
      where: { id },
      data: {
        ...(upgradedSlug ? { slug: upgradedSlug } : {}),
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
        images: {
          deleteMany: {},
          create: data.images.map((img, idx) => ({
            url: img.url,
            alt: img.alt || data.title,
            sortOrder: idx,
          })),
        },
      },
    });

    if (data.variants && data.variants.length > 0) {
      await tx.productVariant.deleteMany({ where: { productId: id } });
      await tx.productVariant.createMany({
        data: data.variants.map((v) => ({
          productId: id,
          size: v.size || "",
          color: v.color || "",
          sku: v.sku ?? null,
          stockQuantity: v.stockQuantity,
          lowStockThreshold: v.lowStockThreshold,
        })),
      });
    }

    return tx.product.findUniqueOrThrow({
      where: { id: prod.id },
      include: { images: { orderBy: { sortOrder: "asc" } }, variants: true },
    });
  });

  await deleteUnreferencedUrls(removedUrls);

  await logAuditEvent({
    session: auth.session,
    action: "PRODUCT_UPDATED",
    entityType: "Product",
    entityId: id,
    summary: `Updated product "${updated.title}"`,
    metadata: { price: updated.price, compareAtPrice: updated.compareAtPrice },
  });

  return NextResponse.json({ product: serializeProduct(updated) });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const auth = await requireAdminRole(["SUPER_ADMIN", "INVENTORY_MANAGER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { images: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
  }

  const imageUrls = existing.images.map((img) => img.url);
  await prisma.product.delete({ where: { id } });
  await deleteUnreferencedUrls(imageUrls);

  await logAuditEvent({
    session: auth.session,
    action: "PRODUCT_DELETED",
    entityType: "Product",
    entityId: id,
    summary: `Deleted product "${existing.title}"`,
  });

  return NextResponse.json({ ok: true, deletedId: id });
}
