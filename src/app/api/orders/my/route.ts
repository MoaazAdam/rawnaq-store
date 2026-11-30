import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { verifySameOrigin } from "@/lib/security/validation";
import { CLIENT_MODIFIABLE_STATUSES, serializeCustomerOrder } from "@/lib/orders";
import { getProductUnitPrice, serializeProduct } from "@/lib/products";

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
    const cancelled = await prisma.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
      include: { items: { include: { product: true } } },
    });
    return NextResponse.json({ order: serializeCustomerOrder(cancelled) });
  }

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

    updates.push({
      itemId: existing.id,
      selectedSize: incoming.selectedSize,
      selectedColor: incoming.selectedColor,
      quantity: incoming.quantity,
      unitPrice: getProductUnitPrice(serializedProd, incoming.selectedSize),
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
  const newTotal = newSubtotal + order.deliveryFee;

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
    include: { items: { include: { product: true } } },
  });

  return NextResponse.json({ order: serializeCustomerOrder(refreshed) });
}
