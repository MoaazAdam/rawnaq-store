import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  normalizePhone,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security/validation";
import {
  CLIENT_MODIFIABLE_STATUSES,
  serializeCustomerOrder,
} from "@/lib/orders";
import { getProductUnitPrice, serializeProduct } from "@/lib/products";
import { restoreVariantStock } from "@/lib/inventory";
import { buildPaymentNotification, createCustomerNotification } from "@/lib/notifications";

const manageOrderSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CANCEL"),
    referenceCode: z.string().min(3),
    customerPhone: z.string().min(8),
  }),
  z.object({
    action: z.literal("UPDATE_ITEMS"),
    referenceCode: z.string().min(3),
    customerPhone: z.string().min(8),
    items: z
      .array(
        z.object({
          itemId: z.string().min(1),
          selectedSize: z.string().max(40).transform(sanitizeText).default(""),
          selectedColor: z.string().max(40).transform(sanitizeText).default(""),
          quantity: z.coerce.number().int().min(1),
        })
      )
      .min(1),
  }),
]);

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`manage-order:${ip}`, 20, 5 * 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "تم تجاوز الحد المسموح من المحاولات. حاول بعد قليل." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = manageOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "البيانات غير صالحة" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const referenceCode = data.referenceCode.trim().toUpperCase();
  const phone = normalizePhone(data.customerPhone);

  const order = await prisma.order.findFirst({
    where: {
      referenceCode,
      customerPhone: phone,
    },
    include: {
      pickupBranch: true,
      items: {
        include: {
          product: {
            include: { images: { orderBy: { sortOrder: "asc" } } },
          },
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json(
      { error: "لم يتم العثور على هذا الطلب أو تم حذفه" },
      { status: 404 }
    );
  }

  if (!CLIENT_MODIFIABLE_STATUSES.has(order.status)) {
    return NextResponse.json(
      { error: "لا يمكن تعديل أو إلغاء الطلب في مرحلته الحالية" },
      { status: 400 }
    );
  }

  if (data.action === "CANCEL") {
    const isPaid = order.paymentStatus === "PAID";
    const nextPaymentStatus = isPaid ? "REFUND_PENDING" : order.paymentStatus;

    const cancelled = await prisma.$transaction(async (tx) => {
      await restoreVariantStock(
        order.items
          .filter((i) => i.productId)
          .map((i) => ({
            productId: i.productId as string,
            size: i.selectedSize,
            color: i.selectedColor,
            quantity: i.quantity,
          })),
        tx
      );

      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED",
          paymentStatus: nextPaymentStatus,
        },
        include: {
          pickupBranch: true,
          items: { include: { product: true } },
        },
      });

      if (order.customerUserId && isPaid) {
        const payNotif = buildPaymentNotification({
          referenceCode: order.referenceCode,
          paymentStatus: "REFUND_PENDING",
        });
        await createCustomerNotification(
          {
            customerUserId: order.customerUserId,
            orderId: order.id,
            type: "PAYMENT_UPDATE",
            ...payNotif,
            href: "/orders",
          },
          tx
        );
      }

      return updated;
    });
    return NextResponse.json({ order: serializeCustomerOrder(cancelled) });
  }

  // UPDATE_ITEMS
  const isPaidOrder = order.paymentStatus === "PAID";
  const existingItemMap = new Map(order.items.map((item) => [item.id, item]));
  const updates: Array<{
    itemId: string;
    selectedSize: string;
    selectedColor: string;
    quantity: number;
    unitPrice: number;
  }> = [];

  for (const incoming of data.items) {
    const existing = existingItemMap.get(incoming.itemId);
    if (!existing) {
      return NextResponse.json(
        { error: "أحد الأصناف غير موجود في هذا الطلب" },
        { status: 400 }
      );
    }
    if (!existing.product || !existing.product.inStock) {
      return NextResponse.json(
        { error: `المنتج "${existing.productTitleSnapshot}" غير متوفر للتعديل حالياً` },
        { status: 400 }
      );
    }

    // PAID orders disallow quantity changes directly from /orders
    if (isPaidOrder && incoming.quantity !== existing.quantity) {
      return NextResponse.json(
        { error: "الطلب مدفوع بالفعل — لا يمكن تغيير الكمية مباشرة. يمكنك تقديم طلب استرجاع/استبدال." },
        { status: 400 }
      );
    }

    const serializedProd = serializeProduct(existing.product);
    if (serializedProd.sizes.length > 0 && !serializedProd.sizes.includes(incoming.selectedSize)) {
      return NextResponse.json(
        { error: `المقاس (${incoming.selectedSize}) غير متوفر للمنتج "${serializedProd.title}"` },
        { status: 400 }
      );
    }
    if (serializedProd.colors.length > 0 && !serializedProd.colors.some((c) => c.name === incoming.selectedColor)) {
      return NextResponse.json(
        { error: `اللون (${incoming.selectedColor}) غير متوفر للمنتج "${serializedProd.title}"` },
        { status: 400 }
      );
    }
    if (incoming.quantity > serializedProd.maxOrderQuantity) {
      return NextResponse.json(
        {
          error: `الحد الأقصى للكمية من "${serializedProd.title}" هو ${serializedProd.maxOrderQuantity} قطع`,
        },
        { status: 400 }
      );
    }

    const unitPrice = getProductUnitPrice(serializedProd, incoming.selectedSize);
    if (isPaidOrder && unitPrice !== existing.unitPriceSnapshot) {
      return NextResponse.json(
        { error: "الطلب مدفوع بالفعل — يُسمح فقط باستبدال المقاس أو اللون بنفس السعر." },
        { status: 400 }
      );
    }

    updates.push({
      itemId: existing.id,
      selectedSize: incoming.selectedSize,
      selectedColor: incoming.selectedColor,
      quantity: incoming.quantity,
      unitPrice,
    });
  }

  const updatedById = new Map(updates.map((u) => [u.itemId, u]));
  let newSubtotal = 0;
  for (const item of order.items) {
    const upd = updatedById.get(item.id);
    const qty = upd ? upd.quantity : item.quantity;
    const price = upd ? upd.unitPrice : item.unitPriceSnapshot;
    newSubtotal += price * qty;
  }
  const newTotal = Math.max(0, newSubtotal - (order.discountAmount || 0) + order.deliveryFee);

  let prevHistory: Array<{
    editedAt: string;
    productTitle: string;
    from: { size: string; color: string; quantity: number };
    to: { size: string; color: string; quantity: number };
  }> = [];
  try {
    const parsedHistory = JSON.parse(order.editHistoryJson || "[]");
    if (Array.isArray(parsedHistory)) prevHistory = parsedHistory;
  } catch {
    prevHistory = [];
  }

  const nowIso = new Date().toISOString();
  const newEntries: typeof prevHistory = [];
  for (const upd of updates) {
    const existing = existingItemMap.get(upd.itemId);
    if (!existing) continue;
    if (
      existing.selectedSize !== upd.selectedSize ||
      existing.selectedColor !== upd.selectedColor ||
      existing.quantity !== upd.quantity
    ) {
      newEntries.push({
        editedAt: nowIso,
        productTitle: existing.productTitleSnapshot,
        from: {
          size: existing.selectedSize,
          color: existing.selectedColor,
          quantity: existing.quantity,
        },
        to: {
          size: upd.selectedSize,
          color: upd.selectedColor,
          quantity: upd.quantity,
        },
      });
    }
  }
  const nextHistoryJson = JSON.stringify([...newEntries, ...prevHistory]);

  await prisma.$transaction(async (tx) => {
    for (const upd of updates) {
      await tx.orderItem.update({
        where: { id: upd.itemId },
        data: {
          selectedSize: upd.selectedSize,
          selectedColor: upd.selectedColor,
          quantity: upd.quantity,
          unitPriceSnapshot: upd.unitPrice,
        },
      });
    }
    await tx.order.update({
      where: { id: order.id },
      data: {
        subtotalAmount: newSubtotal,
        totalAmount: newTotal,
        editHistoryJson: nextHistoryJson,
      },
    });
  });

  const refreshed = await prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: {
      pickupBranch: true,
      items: { include: { product: true } },
    },
  });

  return NextResponse.json({ order: serializeCustomerOrder(refreshed) });
}
