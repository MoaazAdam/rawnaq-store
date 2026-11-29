import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { DELIVERY_STATUSES, PICKUP_STATUSES } from "@/lib/constants";
import { getAdminSession } from "@/lib/security/auth";
import { verifySameOrigin } from "@/lib/security/validation";

const pickupKeys = new Set<string>(PICKUP_STATUSES.map((s) => s.key));
const deliveryKeys = new Set<string>(DELIVERY_STATUSES.map((s) => s.key));

const updateStatusSchema = z.object({
  status: z.string().min(1),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  if (order.status === "CANCELLED") {
    return NextResponse.json(
      { error: "لا يمكن تعديل حالة طلب ملغي" },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = updateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "الحالة مطلوبة" }, { status: 400 });
  }

  const validSet = order.orderType === "PICKUP" ? pickupKeys : deliveryKeys;
  if (!validSet.has(parsed.data.status)) {
    return NextResponse.json(
      { error: "حالة الطلب المختارة لا تتوافق مع نوع هذا الطلب" },
      { status: 400 }
    );
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { status: parsed.data.status },
    include: { items: true },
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

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.order.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  await prisma.order.delete({ where: { id } });
  return NextResponse.json({ ok: true, deletedId: id });
}
