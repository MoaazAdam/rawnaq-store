import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { verifySameOrigin } from "@/lib/security/validation";
import { CLIENT_MODIFIABLE_STATUSES, serializeCustomerOrder } from "@/lib/orders";
import { getProductUnitPrice, serializeProduct } from "@/lib/products";
import { restoreVariantStock } from "@/lib/inventory";
import { buildPaymentNotification, createCustomerNotification } from "@/lib/notifications";

const myOrderPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CANCEL"),
    orderId: z.string().min(1),
  }),
  z.object({
    action: z.literal("UPDATE_ITEMS"),
    orderId: z.string().min(1),
    items: z
      .array(
        z.object({
          itemId: z.string().min(1),
          selectedSize: z.string().max(40),
          selectedColor: z.string().max(40),
          quantity: z.number().int().min(1).max(50),
        })
      )
      .min(1),
  }),
]);

export async function GET() {
  const customer = await getCustomerSession();
  if (!customer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await prisma.order.findMany({
    where: { customerUserId: customer.userId },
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
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    orders: orders.map(serializeCustomerOrder),
  });
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const customer = await getCustomerSession();
  if (!customer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = myOrderPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid data" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const order = await prisma.order.findFirst({
    where: {
      id: data.orderId,
      customerUserId: customer.userId,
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
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (!CLIENT_MODIFIABLE_STATUSES.has(order.status)) {
    return NextResponse.json(
      { error: "Order cannot be modified at its current stage" },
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
        data: { status: "CANCELLED", paymentStatus: nextPaymentStatus },
        include: { pickupBranch: true, items: { include: { product: true } } },
      });

      if (isPaid) {
        const payNotif = buildPaymentNotification({
          referenceCode: order.referenceCode,
          paymentStatus: "REFUND_PENDING",
        });
        await createCustomerNotification(
          {
            customerUserId: customer.userId,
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
      return NextResponse.json({ error: "Item not found in order" }, { status: 400 });
    }
    if (!existing.product || !existing.product.inStock) {
      return NextResponse.json(
        { error: `"${existing.productTitleSnapshot}" is currently out of stock` },
        { status: 400 }
      );
    }

    if (isPaidOrder && incoming.quantity !== existing.quantity) {
      return NextResponse.json(
        { error: "الطلب مدفوع بالفعل — لا يمكن تغيير الكمية مباشرة." },
        { status: 400 }
      );
    }

    const serializedProd = serializeProduct(existing.product);
    if (serializedProd.sizes.length > 0 && !serializedProd.sizes.includes(incoming.selectedSize)) {
      return NextResponse.json({ error: "Selected size unavailable" }, { status: 400 });
    }
    if (
      serializedProd.colors.length > 0 &&
      !serializedProd.colors.some((c) => c.name === incoming.selectedColor)
    ) {
      return NextResponse.json({ error: "Selected color unavailable" }, { status: 400 });
    }
    if (incoming.quantity > serializedProd.maxOrderQuantity) {
      return NextResponse.json({ error: "Quantity exceeds maximum limit" }, { status: 400 });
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
      },
    });
  });

  const refreshed = await prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: { pickupBranch: true, items: { include: { product: true } } },
  });

  return NextResponse.json({ order: serializeCustomerOrder(refreshed) });
}
