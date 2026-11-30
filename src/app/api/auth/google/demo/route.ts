import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getServerSecurityConfig } from "@/lib/config";
import {
  buildCustomerCookieOptions,
  isGoogleOAuthConfigured,
  signCustomerSessionToken,
} from "@/lib/security/customer-auth";
import { verifySameOrigin } from "@/lib/security/validation";

const demoSignInSchema = z.object({
  email: z.string().email().optional(),
  name: z.string().min(2).max(80).optional(),
});

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { demoMode } = getServerSecurityConfig();
  if (!demoMode || isGoogleOAuthConfigured()) {
    return NextResponse.json(
      { error: "Demo Google sign-in is disabled" },
      { status: 403 }
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = demoSignInSchema.safeParse(body);
  const email = (
    parsed.success && parsed.data.email
      ? parsed.data.email
      : "shopper.demo@gmail.com"
  )
    .trim()
    .toLowerCase();
  const name = (
    parsed.success && parsed.data.name ? parsed.data.name : "Ahmed Hassan"
  ).trim();

  const customer = await prisma.customerUser.upsert({
    where: { email },
    create: {
      email,
      name,
      avatarUrl: null,
    },
    update: {
      name,
    },
  });

  const token = signCustomerSessionToken({
    userId: customer.id,
    email: customer.email,
    name: customer.name,
    avatarUrl: customer.avatarUrl,
  });

  const res = NextResponse.json({
    customer: {
      userId: customer.id,
      email: customer.email,
      name: customer.name,
      avatarUrl: customer.avatarUrl,
    },
  });
  res.cookies.set({
    ...buildCustomerCookieOptions(request),
    value: token,
  });
  return res;
}
