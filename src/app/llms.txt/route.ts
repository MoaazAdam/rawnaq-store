import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPublicStoreConfig } from "@/lib/config";
import { DEPARTMENTS } from "@/lib/constants";
import { DEPARTMENT_TRANSLATIONS, localizeProduct, translateArea, translateColor } from "@/lib/i18n";
import { getProductUnitPrice, serializeProduct } from "@/lib/products";
import { getDepartmentSlug, localizePath, toAbsoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET() {
  const storeConfig = getPublicStoreConfig();
  const arAreas = storeConfig.allowedDeliveryAreas.join("، ");
  const enAreas = storeConfig.allowedDeliveryAreas
    .map((a) => translateArea(a, "en"))
    .join(", ");

  const lines: string[] = [
    `# ${storeConfig.storeName}`,
    "",
    `> Bilingual (Arabic RTL / English LTR) ready-to-wear fashion, Egyptian cotton bedding, and footwear store in Cairo, Egypt.`,
    "",
    "## Store Facts & Policies",
    `- **Store Name:** ${storeConfig.storeName}`,
    `- **Primary URL (Arabic):** ${toAbsoluteUrl(localizePath("/", "ar"))}`,
    `- **English URL:** ${toAbsoluteUrl(localizePath("/", "en"))}`,
    `- **Branch Location:** ${storeConfig.address} (Nasr City, Cairo, Egypt)`,
    `- **Opening Hours:** ${storeConfig.hours} (Daily 10:00 AM – 11:00 PM)`,
    `- **Currency:** EGP (${storeConfig.currencyLabel})`,
    `- **In-Store Pickup:** Free (0 EGP / 0 ${storeConfig.currencyLabel})`,
    `- **Local Delivery Fee:** ${storeConfig.deliveryFeeEgp} EGP flat rate`,
    `- **Delivery Coverage Zones:** ${enAreas} (${arAreas})`,
    `- **Order Modification & Cancellation:** Customers can edit item color, size, or quantity or cancel orders from /orders while order status is NEW, READY_FOR_PICKUP, or PREPARING.`,
    `- **WhatsApp Contact:** ${storeConfig.whatsapp} (${storeConfig.whatsappUrl})`,
    "",
    "## Departments",
  ];

  for (const dept of DEPARTMENTS) {
    const slug = getDepartmentSlug(dept.key);
    const enLabel = DEPARTMENT_TRANSLATIONS[dept.key]?.en.label || dept.key;
    const arLabel = DEPARTMENT_TRANSLATIONS[dept.key]?.ar.label || dept.label;
    const enDesc = DEPARTMENT_TRANSLATIONS[dept.key]?.en.description || dept.description;
    lines.push(
      `- **${enLabel} (${arLabel})**: ${enDesc}`,
      `  - AR: ${toAbsoluteUrl(localizePath(`/collections/${slug}`, "ar"))}`,
      `  - EN: ${toAbsoluteUrl(localizePath(`/collections/${slug}`, "en"))}`
    );
  }

  lines.push("", "## Product Catalog");

  try {
    const dbProducts = await prisma.product.findMany({
      include: { images: { orderBy: { sortOrder: "asc" } } },
      orderBy: [{ inStock: "desc" }, { createdAt: "desc" }],
    });

    for (const raw of dbProducts) {
      const product = serializeProduct(raw);
      const en = localizeProduct(product, "en");
      const prices = product.sizes.length
        ? product.sizes.map((s) => getProductUnitPrice(product, s))
        : [product.price];
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const priceLabel =
        minPrice === maxPrice ? `${minPrice} EGP` : `${minPrice}–${maxPrice} EGP`;
      const colorsLabel =
        product.colors.map((c) => translateColor(c.name, "en")).join(", ") || "Standard";
      const sizesLabel = product.sizes.join(", ") || "One Size";

      lines.push(
        `- **${en.title}** (${product.title})`,
        `  - Price: ${priceLabel} | Availability: ${product.inStock ? "In Stock" : "Out of Stock"} | Max Qty/Order: ${product.maxOrderQuantity}`,
        `  - Department: ${DEPARTMENT_TRANSLATIONS[product.department]?.en.label || product.department} (${en.categoryType})`,
        `  - Sizes: ${sizesLabel} | Colors: ${colorsLabel}`,
        `  - Summary: ${en.description}`,
        `  - URLs: ${toAbsoluteUrl(localizePath(`/products/${product.slug}`, "ar"))} | ${toAbsoluteUrl(localizePath(`/products/${product.slug}`, "en"))}`
      );
    }
  } catch {
    lines.push("- Live product catalog is temporarily unavailable.");
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
