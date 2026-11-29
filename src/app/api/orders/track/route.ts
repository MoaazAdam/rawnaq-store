import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/security/validation";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { serializeCustomerOrder } from "@/lib/orders";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const limit = await checkRateLimit(`track:${ip}`, 40, 5 * 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "تم تجاوز الحد المسموح للاستعلام. حاول مرة أخرى بعد قليل." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  const rawPhone = searchParams.get("phone")?.trim() || "";
  const phone = normalizePhone(rawPhone);

  if (!code || !phone) {
    return NextResponse.json(
      { error: "يرجى إدخال رقم الطلب المرجعي ورقم الموبايل" },
      { status: 400 }
    );
  }

  const order = await prisma.order.findFirst({
    where: {
      referenceCode: code,
      customerPhone: phone,
      status: { not: "CANCELLED" },
    },
    include: {
      items: {
        include: { product: true },
      },
    },
  });

  if (!order) {
    return NextResponse.json(
      { error: "لم يتم العثور على طلب مطابق لهذه البيانات" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    order: serializeCustomerOrder(order),
  });
}
