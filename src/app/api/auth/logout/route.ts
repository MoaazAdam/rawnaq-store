import { NextResponse } from "next/server";
import { buildCustomerCookieOptions } from "@/lib/security/customer-auth";
import { verifySameOrigin } from "@/lib/security/validation";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    ...buildCustomerCookieOptions(request),
    value: "",
    maxAge: 0,
  });
  return res;
}
