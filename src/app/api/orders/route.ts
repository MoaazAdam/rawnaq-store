import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPublicStoreConfig } from "@/lib/config";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { createOrderSchema, verifySameOrigin } from "@/lib/security/validation";
import { getProductUnitPrice, serializeProduct } from "@/lib/products";

function generateReferenceCode(): string {
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  const year = new Date().getFullYear().toString().slice(-2);
  return `RNQ-${year}-${randomPart}`;
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const customerSession = await getCustomerSession();
  if (!customerSession) {
    return NextResponse.json(
      { error: "يرجى تسجيل الدخول بحساب جوجل لإتمام الطلب وحفظه في حسابك." },
      { status: 401 }
    );
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`order:${ip}`, 10, 10 * 60);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `تم إرسال عدد كبير من الطلبات. يرجى المحاولة بعد ${limit.retryAfterSeconds} ثانية.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "صيغة البيانات غير صالحة" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || "يرجى مراجعة البيانات المدخلة";
    return NextResponse.json(
      { error: firstError, issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const storeConfig = getPublicStoreConfig();
  const data = parsed.data;

  // Enforce per-item quantity limit & live product availability from DB
  const productIds = Array.from(new Set(data.items.map((item) => item.productId)));
  const dbProducts = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });

  const productMap = new Map(dbProducts.map((p) => [p.id, serializeProduct(p)]));

  // Aggregate quantities per productId+size+color and enforce max per item
  const mergedItems = new Map<
    string,
    {
      productId: string;
      selectedSize: string;
      selectedColor: string;
      quantity: number;
    }
  >();

  for (const item of data.items) {
    const key = `${item.productId}::${item.selectedSize}::${item.selectedColor}`;
    const existing = mergedItems.get(key);
    const nextQty = (existing?.quantity ?? 0) + item.quantity;
    mergedItems.set(key, {
      productId: item.productId,
      selectedSize: item.selectedSize,
      selectedColor: item.selectedColor,
      quantity: nextQty,
    });
  }

  const orderItemsToCreate: Array<{
    productId: string;
    productTitleSnapshot: string;
    productImageSnapshot: string | null;
    unitPriceSnapshot: number;
    selectedSize: string;
    selectedColor: string;
    quantity: number;
  }> = [];

  let subtotalAmount = 0;

  for (const item of mergedItems.values()) {
    const product = productMap.get(item.productId);
    if (!product) {
      return NextResponse.json(
        { error: "أحد المنتجات في سلتك لم يعد متوفراً" },
        { status: 400 }
      );
    }
    if (!product.inStock) {
      return NextResponse.json(
        { error: `المنتج "${product.title}" غير متوفر حالياً` },
        { status: 400 }
      );
    }
    const maxForProduct = product.maxOrderQuantity || storeConfig.maxItemQuantity;
    if (item.quantity > maxForProduct) {
      return NextResponse.json(
        {
          error: `الحد الأقصى لطلب "${product.title}" هو ${maxForProduct} قطعة في الطلب الواحد.`,
        },
        { status: 400 }
      );
    }
    if (product.sizes.length > 0 && !product.sizes.includes(item.selectedSize)) {
      return NextResponse.json(
        { error: `المقاس المختار (${item.selectedSize}) غير متوفر للمنتج "${product.title}"` },
        { status: 400 }
      );
    }
    if (product.sizes.length === 0 && item.selectedSize !== "") {
      return NextResponse.json(
        { error: `المنتج "${product.title}" لا يحتوي على مقاسات` },
        { status: 400 }
      );
    }
    if (product.colors.length > 0 && !product.colors.some((c) => c.name === item.selectedColor)) {
      return NextResponse.json(
        { error: `اللون المختار (${item.selectedColor}) غير متوفر للمنتج "${product.title}"` },
        { status: 400 }
      );
    }
    if (product.colors.length === 0 && item.selectedColor !== "") {
      return NextResponse.json(
        { error: `المنتج "${product.title}" لا يحتوي على ألوان` },
        { status: 400 }
      );
    }

    const unitPrice = getProductUnitPrice(product, item.selectedSize);
    subtotalAmount += unitPrice * item.quantity;
    orderItemsToCreate.push({
      productId: product.id,
      productTitleSnapshot: product.title,
      productImageSnapshot: product.images[0]?.url ?? null,
      unitPriceSnapshot: unitPrice,
      selectedSize: item.selectedSize,
      selectedColor: item.selectedColor,
      quantity: item.quantity,
    });
  }

  const deliveryFee = data.orderType === "DELIVERY" ? storeConfig.deliveryFeeEgp : 0;
  const totalAmount = subtotalAmount + deliveryFee;
  const initialStatus = data.orderType === "PICKUP" ? "NEW" : "PREPARING";

  const order = await prisma.order.create({
    data: {
      referenceCode: generateReferenceCode(),
      customerUserId: customerSession.userId,
      orderType: data.orderType,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      deliveryArea: data.orderType === "DELIVERY" ? data.deliveryArea : null,
      deliveryAddress: data.orderType === "DELIVERY" ? data.deliveryAddress : null,
      notes: data.notes,
      subtotalAmount,
      deliveryFee,
      totalAmount,
      status: initialStatus,
      items: {
        create: orderItemsToCreate,
      },
    },
    include: { items: true },
  });

  return NextResponse.json(
    {
      order: {
        referenceCode: order.referenceCode,
        orderType: order.orderType,
        status: order.status,
        subtotalAmount: order.subtotalAmount,
        deliveryFee: order.deliveryFee,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
