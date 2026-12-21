import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { getActivePaymentMode } from "@/lib/config";
import { restoreVariantStock } from "@/lib/inventory";
import { buildPaymentNotification, createCustomerNotification } from "@/lib/notifications";

export async function POST(request: Request) {
  if (getActivePaymentMode() !== "sandbox") {
    return NextResponse.json(
      { error: "Sandbox payment completion is disabled in live mode." },
      { status: 403 }
    );
  }

  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    referenceCode?: string;
    outcome?: "PAID" | "FAILED";
    method?: "PAYMOB_CARD" | "APPLE_PAY";
  };

  const referenceCode = (body.referenceCode || "").trim().toUpperCase();
  const outcome = body.outcome === "FAILED" ? "FAILED" : "PAID";

  if (!referenceCode) {
    return NextResponse.json({ error: "رقم الطلب مطلوب" }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: {
      referenceCode,
      customerUserId: session.userId,
    },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  if (order.paymentStatus === "PAID") {
    return NextResponse.json({ ok: true, paymentStatus: "PAID", referenceCode: order.referenceCode });
  }

  await prisma.$transaction(async (tx) => {
    if (outcome === "FAILED") {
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

    await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: outcome,
        paymentProvider: "SANDBOX",
        paidAt: outcome === "PAID" ? new Date() : null,
      },
    });

    await tx.paymentTransaction.updateMany({
      where: { orderId: order.id, status: "PENDING" },
      data: { status: outcome },
    });

    const notif = buildPaymentNotification({
      referenceCode: order.referenceCode,
      paymentStatus: outcome,
    });
    await createCustomerNotification(
      {
        customerUserId: session.userId,
        orderId: order.id,
        type: "PAYMENT_UPDATE",
        ...notif,
        href: "/orders",
      },
      tx
    );
  });

  return NextResponse.json({
    ok: true,
    paymentStatus: outcome,
    referenceCode: order.referenceCode,
  });
}
