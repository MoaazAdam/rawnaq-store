import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { normalizePhone, sanitizeText } from "@/lib/security/validation";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const user = await prisma.customerUser.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, defaultPhone: true, avatarUrl: true },
  });
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    defaultPhone?: string;
  };

  const data: { name?: string; defaultPhone?: string | null } = {};
  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    data.name = sanitizeText(body.name);
  }
  if (typeof body.defaultPhone === "string") {
    const cleaned = normalizePhone(body.defaultPhone);
    if (cleaned && !/^01[0125]\d{8}$/.test(cleaned)) {
      return NextResponse.json({ error: "يرجى إدخال رقم موبايل مصري صحيح" }, { status: 400 });
    }
    data.defaultPhone = cleaned || null;
  }

  const user = await prisma.customerUser.update({
    where: { id: session.userId },
    data,
    select: { id: true, email: true, name: true, defaultPhone: true, avatarUrl: true },
  });

  return NextResponse.json({ user });
}
