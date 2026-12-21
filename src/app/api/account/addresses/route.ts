import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { customerAddressSchema } from "@/lib/security/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const addresses = await prisma.customerAddress.findMany({
    where: { customerUserId: session.userId },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });

  return NextResponse.json({ addresses });
}

export async function POST(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = customerAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات العنوان غير صالحة" },
      { status: 400 }
    );
  }

  const address = await prisma.$transaction(async (tx) => {
    const existingCount = await tx.customerAddress.count({
      where: { customerUserId: session.userId },
    });
    const makeDefault = parsed.data.isDefault || existingCount === 0;

    if (makeDefault) {
      await tx.customerAddress.updateMany({
        where: { customerUserId: session.userId },
        data: { isDefault: false },
      });
    }

    return tx.customerAddress.create({
      data: {
        customerUserId: session.userId,
        label: parsed.data.label,
        recipientName: parsed.data.recipientName,
        phone: parsed.data.phone,
        area: parsed.data.area,
        streetAddress: parsed.data.streetAddress,
        notes: parsed.data.notes ?? null,
        isDefault: makeDefault,
      },
    });
  });

  return NextResponse.json({ address }, { status: 201 });
}
