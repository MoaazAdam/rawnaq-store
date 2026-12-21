import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { customerAddressSchema } from "@/lib/security/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.customerAddress.findFirst({
    where: { id, customerUserId: session.userId },
  });
  if (!existing) {
    return NextResponse.json({ error: "العنوان غير موجود" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  if (body.isDefault === true && Object.keys(body).length === 1) {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.customerAddress.updateMany({
        where: { customerUserId: session.userId },
        data: { isDefault: false },
      });
      return tx.customerAddress.update({
        where: { id },
        data: { isDefault: true },
      });
    });
    return NextResponse.json({ address: updated });
  }

  const parsed = customerAddressSchema.safeParse({
    label: body.label ?? existing.label,
    recipientName: body.recipientName ?? existing.recipientName,
    phone: body.phone ?? existing.phone,
    area: body.area ?? existing.area,
    streetAddress: body.streetAddress ?? existing.streetAddress,
    notes: body.notes ?? existing.notes,
    isDefault: body.isDefault ?? existing.isDefault,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات العنوان غير صالحة" },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) {
      await tx.customerAddress.updateMany({
        where: { customerUserId: session.userId },
        data: { isDefault: false },
      });
    }
    return tx.customerAddress.update({
      where: { id },
      data: {
        label: parsed.data.label,
        recipientName: parsed.data.recipientName,
        phone: parsed.data.phone,
        area: parsed.data.area,
        streetAddress: parsed.data.streetAddress,
        notes: parsed.data.notes ?? null,
        isDefault: parsed.data.isDefault,
      },
    });
  });

  return NextResponse.json({ address: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await prisma.customerAddress.deleteMany({
    where: { id, customerUserId: session.userId },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "العنوان غير موجود" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
