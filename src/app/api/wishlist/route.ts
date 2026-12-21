import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";
import { serializeProduct } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ items: [], productIds: [] });
  }

  const rows = await prisma.wishlistItem.findMany({
    where: { customerUserId: session.userId },
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const products = rows.map((r) => serializeProduct(r.product));
  return NextResponse.json({
    items: products,
    productIds: products.map((p) => p.id),
  });
}

export async function POST(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { productId?: string };
  if (!body.productId) {
    return NextResponse.json({ error: "معرف المنتج مطلوب" }, { status: 400 });
  }

  await prisma.wishlistItem.upsert({
    where: {
      customerUserId_productId: {
        customerUserId: session.userId,
        productId: body.productId,
      },
    },
    create: {
      customerUserId: session.userId,
      productId: body.productId,
    },
    update: {},
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "معرف المنتج مطلوب" }, { status: 400 });
  }

  await prisma.wishlistItem.deleteMany({
    where: {
      customerUserId: session.userId,
      productId,
    },
  });

  return NextResponse.json({ ok: true });
}
