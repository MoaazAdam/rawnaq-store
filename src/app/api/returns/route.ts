import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { returnRequestInputSchema } from "@/lib/security/validation";
import { isWithinReturnWindow } from "@/lib/orders";
import { createCustomerNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ returns: [] });
  }

  const returns = await prisma.returnRequest.findMany({
    where: { customerUserId: session.userId },
    include: { order: { select: { referenceCode: true, totalAmount: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    returns: returns.map((r) => ({
      id: r.id,
      referenceCode: r.referenceCode,
      orderId: r.orderId,
      orderReferenceCode: r.order.referenceCode,
      type: r.type,
      reason: r.reason,
      items: JSON.parse(r.itemsJson || "[]"),
      status: r.status,
      adminNote: r.adminNote,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = returnRequestInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات الطلب غير صالحة" },
      { status: 400 }
    );
  }

  const order = await prisma.order.findFirst({
    where: {
      id: parsed.data.orderId,
      customerUserId: session.userId,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  if (order.status !== "PICKED_UP" && order.status !== "DELIVERED") {
    return NextResponse.json(
      { error: "يمكن طلب الإرجاع أو الاستبدال للطلبات المكتملة فقط" },
      { status: 400 }
    );
  }

  if (!isWithinReturnWindow(order.updatedAt, 14)) {
    return NextResponse.json(
      { error: "انتهت مدة الإرجاع/الاستبدال (14 يوماً)" },
      { status: 400 }
    );
  }

  const year = new Date().getFullYear().toString().slice(-2);
  const code = `RET-${year}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  const created = await prisma.$transaction(async (tx) => {
    const req = await tx.returnRequest.create({
      data: {
        referenceCode: code,
        orderId: order.id,
        customerUserId: session.userId,
        type: parsed.data.type,
        reason: parsed.data.reason,
        itemsJson: JSON.stringify(parsed.data.items),
        status: "PENDING",
      },
    });

    await createCustomerNotification(
      {
        customerUserId: session.userId,
        orderId: order.id,
        type: "RETURN_UPDATE",
        titleAr: "تم استلام طلب الإرجاع/الاستبدال",
        titleEn: "Return/Exchange request received",
        bodyAr: `تم تسجيل طلبك رقم ${code} للطلب ${order.referenceCode} وهو قيد المراجعة.`,
        bodyEn: `Your request ${code} for order ${order.referenceCode} is under review.`,
        href: "/orders?tab=returns",
      },
      tx
    );

    return req;
  });

  return NextResponse.json({ returnRequest: created }, { status: 201 });
}
