import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isPaymobConfigured } from "@/lib/config";
import { verifyPaymobHmac } from "@/lib/payments/paymob-adapter";
import { restoreVariantStock } from "@/lib/inventory";
import { buildPaymentNotification, createCustomerNotification } from "@/lib/notifications";

export async function POST(request: Request) {
  // Graceful no-op when merchant keys are not configured
  if (!isPaymobConfigured()) {
    return NextResponse.json({ ok: true, mode: "sandbox_dormant" });
  }

  const { searchParams } = new URL(request.url);
  const hmac = searchParams.get("hmac") || "";

  let payload: { obj?: Record<string, unknown> };
  try {
    payload = (await request.json()) as { obj?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const obj = payload.obj;
  if (!obj) {
    return NextResponse.json({ error: "Missing payload obj" }, { status: 400 });
  }

  const orderObj = (obj.order || {}) as Record<string, unknown>;
  const sourceData = (obj.source_data || {}) as Record<string, unknown>;

  const fields = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    orderObj.id,
    obj.owner,
    obj.pending,
    sourceData.pan,
    sourceData.sub_type,
    sourceData.type,
    obj.success,
  ]
    .map((v) => (v === undefined || v === null ? "" : String(v)))
    .join("");

  if (!verifyPaymobHmac(fields, hmac)) {
    return NextResponse.json({ error: "Invalid HMAC signature" }, { status: 401 });
  }

  const referenceCode = String(orderObj.merchant_order_id || "").trim().toUpperCase();
  const success = obj.success === true;
  const providerRef = String(obj.id || "");

  if (!referenceCode) {
    return NextResponse.json({ ok: true });
  }

  const order = await prisma.order.findUnique({
    where: { referenceCode },
    include: { items: true },
  });
  if (!order) {
    return NextResponse.json({ ok: true });
  }

  // Idempotency guard
  if (order.paymentStatus === "PAID" && success) {
    return NextResponse.json({ ok: true, idempotent: true });
  }

  const nextStatus = success ? "PAID" : "FAILED";

  await prisma.$transaction(async (tx) => {
    if (!success) {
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
        paymentStatus: nextStatus,
        paymentProvider: "PAYMOB",
        paymentReference: providerRef || order.paymentReference,
        paidAt: success ? new Date() : null,
      },
    });

    if (providerRef) {
      await tx.paymentTransaction.upsert({
        where: { providerReference: providerRef },
        create: {
          orderId: order.id,
          provider: "PAYMOB",
          method: order.paymentMethod,
          providerReference: providerRef,
          amount: order.totalAmount,
          currency: "EGP",
          status: nextStatus,
          rawPayloadJson: JSON.stringify(obj),
        },
        update: {
          status: nextStatus,
          rawPayloadJson: JSON.stringify(obj),
        },
      });
    }

    if (order.customerUserId) {
      const notif = buildPaymentNotification({
        referenceCode: order.referenceCode,
        paymentStatus: nextStatus,
      });
      await createCustomerNotification(
        {
          customerUserId: order.customerUserId,
          orderId: order.id,
          type: "PAYMENT_UPDATE",
          ...notif,
          href: "/orders",
        },
        tx
      );
    }
  });

  return NextResponse.json({ ok: true });
}
