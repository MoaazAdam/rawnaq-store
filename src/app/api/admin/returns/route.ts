import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";

export async function GET() {
  const auth = await requireAdminRole(["SUPER_ADMIN", "ORDER_MANAGER"]);
  if (auth.error) return auth.error;
  const returns = await prisma.returnRequest.findMany({
    include: {
      order: { select: { referenceCode: true, totalAmount: true, paymentStatus: true } },
      customerUser: { select: { name: true, email: true, defaultPhone: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    returns: returns.map((r) => ({
      ...r,
      items: JSON.parse(r.itemsJson || "[]"),
    })),
  });
}
