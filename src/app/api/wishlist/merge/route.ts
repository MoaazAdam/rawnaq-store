import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";

export async function POST(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { productIds?: string[] };
  const ids = Array.isArray(body.productIds)
    ? Array.from(new Set(body.productIds.filter((id) => typeof id === "string" && id.trim())))
    : [];

  if (ids.length > 0) {
    const validProducts = await prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    for (const prod of validProducts) {
      await prisma.wishlistItem.upsert({
        where: {
          customerUserId_productId: {
            customerUserId: session.userId,
            productId: prod.id,
          },
        },
        create: {
          customerUserId: session.userId,
          productId: prod.id,
        },
        update: {},
      });
    }
  }

  const rows = await prisma.wishlistItem.findMany({
    where: { customerUserId: session.userId },
    select: { productId: true },
  });

  return NextResponse.json({ productIds: rows.map((r) => r.productId) });
}
