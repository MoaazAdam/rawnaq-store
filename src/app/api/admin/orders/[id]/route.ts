import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { DELIVERY_STATUSES, PICKUP_STATUSES } from "@/lib/constants";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { sanitizeText, verifySameOrigin } from "@/lib/security/validation";
import { restoreVariantStock } from "@/lib/inventory";
import {
  buildOrderStatusNotification,
  buildPaymentNotification,
  createCustomerNotification,
} from "@/lib/notifications";

const pickupKeys = new Set<string>(PICKUP_STATUSES.map((s) => s.key));
const deliveryKeys = new Set<string>(DELIVERY_STATUSES.map((s) => s.key));

const updateOrderSchema = z.object({
  status: z.string().min(1).optional(),
  estimatedDeliveryText: z
    .string()
    .max(120)
    .optional()
    .nullable()
    .transform((v) => (v ? sanitizeText(v) : null)),
  paymentStatus: z.enum(["REFUNDED", "PAID"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const auth = await requireAdminRole(["SUPER_ADMIN", "ORDER_MANAGER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, pickupBranch: true },
  });
  if (!order) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات التحديث غير صالحة" }, { status: 400 });
  }

  // Only SUPER_ADMIN can finalize refunds
  if (parsed.data.paymentStatus === "REFUNDED" && auth.session.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "صلاحية المدير العام مطلوبة لتأكيد استرداد المبلغ" },
      { status: 403 }
    );
  }

  const dataToUpdate: {
    status?: string;
    estimatedDeliveryText?: string | null;
    paymentStatus?: string;
  } = {};

  if (parsed.data.status) {
    if (order.status === "CANCELLED") {
      return NextResponse.json({ error: "لا يمكن تعديل حالة طلب ملغي" }, { status: 400 });
    }
    const validSet = order.orderType === "PICKUP" ? pickupKeys : deliveryKeys;
    if (!validSet.has(parsed.data.status)) {
      return NextResponse.json(
        { error: "حالة الطلب المختارة لا تتوافق مع نوع هذا الطلب" },
        { status: 400 }
      );
    }
    dataToUpdate.status = parsed.data.status;
    if (parsed.data.status === "CANCELLED" && order.paymentStatus === "PAID") {
      dataToUpdate.paymentStatus = "REFUND_PENDING";
    }
  }

  if (parsed.data.estimatedDeliveryText !== undefined) {
    dataToUpdate.estimatedDeliveryText = parsed.data.estimatedDeliveryText;
  }

  if (parsed.data.paymentStatus) {
    dataToUpdate.paymentStatus = parsed.data.paymentStatus;
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (dataToUpdate.status === "CANCELLED") {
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
    }

    const upd = await tx.order.update({
      where: { id },
      data: dataToUpdate,
      include: { items: true, pickupBranch: true },
    });

    if (order.customerUserId && dataToUpdate.status && dataToUpdate.status !== order.status) {
      const notif = buildOrderStatusNotification({
        referenceCode: order.referenceCode,
        status: dataToUpdate.status,
        branchNameAr: order.pickupBranch?.nameAr,
        branchNameEn: order.pickupBranch?.nameEn,
        estimatedDeliveryText: dataToUpdate.estimatedDeliveryText ?? order.estimatedDeliveryText,
      });
      if (notif) {
        await createCustomerNotification(
          {
            customerUserId: order.customerUserId,
            orderId: order.id,
            type: "ORDER_STATUS",
            ...notif,
            href: "/orders",
          },
          tx
        );
      }
    }

    if (
      order.customerUserId &&
      dataToUpdate.paymentStatus &&
      (dataToUpdate.paymentStatus === "REFUNDED" || dataToUpdate.paymentStatus === "REFUND_PENDING")
    ) {
      const payNotif = buildPaymentNotification({
        referenceCode: order.referenceCode,
        paymentStatus: dataToUpdate.paymentStatus,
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

    return upd;
  });

  await logAuditEvent({
    session: auth.session,
    action: "ORDER_STATUS_UPDATED",
    entityType: "Order",
    entityId: id,
    summary: `Updated order ${order.referenceCode}: ${JSON.stringify(dataToUpdate)}`,
    metadata: dataToUpdate,
  });

  return NextResponse.json({ order: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.order.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  await prisma.order.delete({ where: { id } });
  await logAuditEvent({
    session: auth.session,
    action: "ORDER_DELETED",
    entityType: "Order",
    entityId: id,
    summary: `Deleted order ${existing.referenceCode}`,
  });

  return NextResponse.json({ ok: true, deletedId: id });
}
