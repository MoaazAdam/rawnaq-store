import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { couponInputSchema } from "@/lib/security/validation";

export async function GET() {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ coupons });
}

export async function POST(request: Request) {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  const parsed = couponInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid coupon" }, { status: 400 });
  }

  const created = await prisma.coupon.create({
    data: {
      code: parsed.data.code,
      titleAr: parsed.data.titleAr,
      titleEn: parsed.data.titleEn,
      type: parsed.data.type,
      value: parsed.data.value,
      minOrderAmount: parsed.data.minOrderAmount,
      maxDiscountAmount: parsed.data.maxDiscountAmount ?? null,
      usageLimit: parsed.data.usageLimit ?? null,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      isActive: parsed.data.isActive,
    },
  });

  await logAuditEvent({
    session: auth.session,
    action: "COUPON_CREATED",
    entityType: "Coupon",
    entityId: created.id,
    summary: `Created coupon ${created.code}`,
  });

  return NextResponse.json({ coupon: created }, { status: 201 });
}
