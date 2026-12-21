import { NextResponse } from "next/server";
import { validateCouponForSubtotal } from "@/lib/coupons";

export async function POST(request: Request) {
  let body: { code?: string; subtotal?: number };
  try {
    body = (await request.json()) as { code?: string; subtotal?: number };
  } catch {
    return NextResponse.json({ valid: false, errorAr: "صيغة غير صالحة", errorEn: "Invalid payload" }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code : "";
  const subtotal = typeof body.subtotal === "number" && Number.isFinite(body.subtotal) ? Math.max(0, Math.round(body.subtotal)) : 0;

  const result = await validateCouponForSubtotal(code, subtotal);
  return NextResponse.json(result, { status: result.valid ? 200 : 400 });
}
