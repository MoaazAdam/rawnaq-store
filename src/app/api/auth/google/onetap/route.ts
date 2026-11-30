import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  buildCustomerCookieOptions,
  signCustomerSessionToken,
} from "@/lib/security/customer-auth";
import { verifySameOrigin } from "@/lib/security/validation";

const oneTapSchema = z.object({
  credential: z.string().min(20),
});

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return NextResponse.json(
      { error: "GOOGLE_CLIENT_ID is not configured" },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = oneTapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid credential" }, { status: 400 });
  }

  try {
    // Verify Google ID token with Google's tokeninfo endpoint
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        parsed.data.credential
      )}`,
      { cache: "no-store" }
    );

    if (!verifyRes.ok) {
      return NextResponse.json({ error: "Invalid Google token" }, { status: 401 });
    }

    const tokenInfo = (await verifyRes.json()) as {
      aud?: string;
      sub?: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
      picture?: string;
    };

    if (tokenInfo.aud !== clientId || !tokenInfo.email) {
      return NextResponse.json({ error: "Token audience mismatch" }, { status: 401 });
    }

    if (tokenInfo.email_verified !== true && tokenInfo.email_verified !== "true") {
      return NextResponse.json({ error: "Google email not verified" }, { status: 401 });
    }

    const email = tokenInfo.email.trim().toLowerCase();
    const customer = await prisma.customerUser.upsert({
      where: { email },
      create: {
        email,
        name: tokenInfo.name?.trim() || email.split("@")[0],
        avatarUrl: tokenInfo.picture || null,
        googleSub: tokenInfo.sub || null,
      },
      update: {
        name: tokenInfo.name?.trim() || email.split("@")[0],
        avatarUrl: tokenInfo.picture || null,
        googleSub: tokenInfo.sub || null,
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
  } catch (err) {
    console.error("Google One Tap verification error:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
