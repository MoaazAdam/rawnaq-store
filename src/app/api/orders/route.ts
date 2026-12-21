import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPublicStoreConfig } from "@/lib/config";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { createOrderSchema, verifySameOrigin } from "@/lib/security/validation";
import { getProductUnitPrice, serializeProduct } from "@/lib/products";
import { computeCouponDiscount, normalizeCouponCode } from "@/lib/coupons";
import { decrementVariantStock } from "@/lib/inventory";
import { getPaymentAdapter } from "@/lib/payments";
import { createCustomerNotification } from "@/lib/notifications";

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

  // Validate pickup branch if provided
  let pickupBranchId: string | null = null;
  if (data.orderType === "PICKUP" && data.pickupBranchId) {
    const branch = await prisma.branch.findFirst({
      where: { id: data.pickupBranchId, isActive: true, isPickupPoint: true },
      select: { id: true },
    });
    if (branch) {
      pickupBranchId = branch.id;
    }
  } else if (data.orderType === "PICKUP") {
    const firstBranch = await prisma.branch.findFirst({
      where: { isActive: true, isPickupPoint: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true },
    });
    pickupBranchId = firstBranch?.id ?? null;
  }

  // Enforce per-item quantity limit & live product availability from DB
  const productIds = Array.from(new Set(data.items.map((item) => item.productId)));
  const dbProducts = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { images: { orderBy: { sortOrder: "asc" } }, variants: true },
  });

  const productMap = new Map(dbProducts.map((p) => [p.id, serializeProduct(p)]));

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
    mergedItems.set(key, {
      productId: item.productId,
      selectedSize: item.selectedSize,
      selectedColor: item.selectedColor,
      quantity: (existing?.quantity ?? 0) + item.quantity,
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
    if (product.colors.length > 0 && !product.colors.some((c) => c.name === item.selectedColor)) {
      return NextResponse.json(
        { error: `اللون المختار (${item.selectedColor}) غير متوفر للمنتج "${product.title}"` },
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
  const initialStatus = data.orderType === "PICKUP" ? "NEW" : "PREPARING";
  const isOnlinePayment = data.paymentMethod !== "COD";
  const referenceCode = generateReferenceCode();

  let txResult: {
    ok: true;
    order: {
      id: string;
      referenceCode: string;
      orderType: string;
      status: string;
      subtotalAmount: number;
      discountAmount: number;
      deliveryFee: number;
      totalAmount: number;
      paymentMethod: string;
      paymentStatus: string;
      createdAt: Date;
    };
  } | { ok: false; error: string };

  try {
    txResult = await prisma.$transaction(async (tx) => {
      // 1. Validate & atomically increment coupon if provided
      let appliedCouponCode: string | null = null;
      let discountAmount = 0;

      if (data.couponCode && data.couponCode.trim()) {
        const code = normalizeCouponCode(data.couponCode);
        const now = new Date();
        const coupon = await tx.coupon.findUnique({ where: { code } });
        if (!coupon || !coupon.isActive) {
          return { ok: false, error: "كود الخصم غير صالح أو غير مفعل" };
        }
        if (coupon.startsAt && coupon.startsAt > now) {
          return { ok: false, error: "كود الخصم لم يبدأ بعد" };
        }
        if (coupon.expiresAt && coupon.expiresAt < now) {
          return { ok: false, error: "انتهت صلاحية كود الخصم" };
        }
        if (subtotalAmount < coupon.minOrderAmount) {
          return {
            ok: false,
            error: `الحد الأدنى للطلب لاستخدام هذا الكود هو ${coupon.minOrderAmount} ج.م`,
          };
        }
        if (coupon.usageLimit !== null) {
          const bumped = await tx.coupon.updateMany({
            where: { id: coupon.id, usedCount: { lt: coupon.usageLimit } },
            data: { usedCount: { increment: 1 } },
          });
          if (bumped.count === 0) {
            return { ok: false, error: "تم الوصول للحد الأقصى لاستخدام هذا الكود" };
          }
        } else {
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          });
        }

        appliedCouponCode = coupon.code;
        discountAmount = computeCouponDiscount(coupon, subtotalAmount);
      }

      // 2. Transactional variant stock decrement
      const stockRes = await decrementVariantStock(
        orderItemsToCreate.map((it) => ({
          productId: it.productId,
          size: it.selectedSize,
          color: it.selectedColor,
          quantity: it.quantity,
        })),
        tx
      );
      if (!stockRes.ok) {
        throw new Error(`STOCK_ERROR:${stockRes.errorAr}`);
      }

      // 3. Create Order
      const totalAmount = Math.max(0, subtotalAmount - discountAmount + deliveryFee);
      const created = await tx.order.create({
        data: {
          referenceCode,
          customerUserId: customerSession.userId,
          pickupBranchId,
          orderType: data.orderType,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          deliveryArea: data.orderType === "DELIVERY" ? data.deliveryArea : null,
          deliveryAddress: data.orderType === "DELIVERY" ? data.deliveryAddress : null,
          notes: data.notes,
          couponCode: appliedCouponCode,
          discountAmount,
          paymentMethod: data.paymentMethod,
          paymentStatus: isOnlinePayment ? "PENDING" : "UNPAID",
          paymentProvider: "NONE",
          subtotalAmount,
          deliveryFee,
          totalAmount,
          status: initialStatus,
          items: {
            create: orderItemsToCreate,
          },
        },
      });

      // 4. Save default phone & optional address
      await tx.customerUser.update({
        where: { id: customerSession.userId },
        data: { defaultPhone: data.customerPhone },
      });

      if (data.orderType === "DELIVERY" && data.saveAddress && data.deliveryArea && data.deliveryAddress) {
        const count = await tx.customerAddress.count({
          where: { customerUserId: customerSession.userId },
        });
        await tx.customerAddress.create({
          data: {
            customerUserId: customerSession.userId,
            label: (data.addressLabel || "Home").trim() || "Home",
            recipientName: data.customerName,
            phone: data.customerPhone,
            area: data.deliveryArea,
            streetAddress: data.deliveryAddress,
            notes: data.notes ?? null,
            isDefault: count === 0,
          },
        });
      }

      // 5. Create bilingual customer notification
      await createCustomerNotification(
        {
          customerUserId: customerSession.userId,
          orderId: created.id,
          type: "ORDER_CREATED",
          titleAr: "تم استلام طلبك بنجاح",
          titleEn: "Your order has been placed",
          bodyAr: `تم تسجيل طلبك رقم ${created.referenceCode} بنجاح${isOnlinePayment ? " — يرجى إتمام عملية الدفع." : "."}`,
          bodyEn: `Order ${created.referenceCode} has been received${isOnlinePayment ? " — please complete your payment." : "."}`,
          href: isOnlinePayment ? `/checkout/pay/${created.referenceCode}` : "/orders",
        },
        tx
      );

      return { ok: true, order: created };
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message.startsWith("STOCK_ERROR:")) {
      return NextResponse.json({ error: message.replace("STOCK_ERROR:", "") }, { status: 400 });
    }
    throw err;
  }

  if (!txResult.ok) {
    return NextResponse.json({ error: txResult.error }, { status: 400 });
  }

  const createdOrder = txResult.order;
  let redirectUrl: string | null = null;

  if (isOnlinePayment) {
    const adapter = getPaymentAdapter();
    const session = await adapter.createSession({
      orderId: createdOrder.id,
      referenceCode: createdOrder.referenceCode,
      amountEgp: createdOrder.totalAmount,
      method: data.paymentMethod as "PAYMOB_CARD" | "APPLE_PAY",
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerEmail: customerSession.email,
    });

    await prisma.$transaction([
      prisma.order.update({
        where: { id: createdOrder.id },
        data: {
          paymentProvider: session.provider,
          paymentReference: session.providerReference,
        },
      }),
      prisma.paymentTransaction.create({
        data: {
          orderId: createdOrder.id,
          provider: session.provider,
          method: data.paymentMethod,
          providerReference: session.providerReference,
          amount: createdOrder.totalAmount,
          currency: "EGP",
          status: "PENDING",
          rawPayloadJson: JSON.stringify(session.rawPayload ?? {}),
        },
      }),
    ]);

    redirectUrl = session.redirectUrl;
  }

  return NextResponse.json(
    {
      redirectUrl,
      order: {
        referenceCode: createdOrder.referenceCode,
        orderType: createdOrder.orderType,
        status: createdOrder.status,
        paymentMethod: createdOrder.paymentMethod,
        paymentStatus: createdOrder.paymentStatus,
        subtotalAmount: createdOrder.subtotalAmount,
        discountAmount: createdOrder.discountAmount,
        deliveryFee: createdOrder.deliveryFee,
        totalAmount: createdOrder.totalAmount,
        createdAt: createdOrder.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
