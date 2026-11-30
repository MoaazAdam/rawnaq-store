import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSecurityConfig } from "@/lib/config";
import {
  buildCustomerCookieOptions,
  isGoogleOAuthConfigured,
  signCustomerSessionToken,
} from "@/lib/security/customer-auth";

export async function GET(request: Request) {
  const { appUrl } = getServerSecurityConfig();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const stateRaw = url.searchParams.get("state");

  if (!isGoogleOAuthConfigured() || !code || !stateRaw) {
    return NextResponse.redirect(new URL("/", appUrl));
  }

  let parsedState: { state?: string; returnTo?: string } = {};
  try {
    parsedState = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8"));
  } catch {
    return NextResponse.redirect(new URL("/", appUrl));
  }

  const cookieStore = await cookies();
  const expectedState = cookieStore.get("rawnaq_oauth_state")?.value;
  if (!expectedState || parsedState.state !== expectedState) {
    return NextResponse.redirect(new URL("/", appUrl));
  }

  const returnTo =
    parsedState.returnTo && parsedState.returnTo.startsWith("/")
      ? parsedState.returnTo
      : "/";

  const redirectUri = `${appUrl.replace(/\/$/, "")}/api/auth/google/callback`;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL(returnTo, appUrl));
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(new URL(returnTo, appUrl));
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileRes.ok) {
      return NextResponse.redirect(new URL(returnTo, appUrl));
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };
    if (!profile.email) {
      return NextResponse.redirect(new URL(returnTo, appUrl));
    }

    const email = profile.email.trim().toLowerCase();
    const customer = await prisma.customerUser.upsert({
      where: { email },
      create: {
        email,
        name: profile.name?.trim() || email.split("@")[0],
        avatarUrl: profile.picture || null,
        googleSub: profile.sub || null,
      },
      update: {
        name: profile.name?.trim() || email.split("@")[0],
        avatarUrl: profile.picture || null,
        googleSub: profile.sub || null,
      },
    });

    const sessionToken = signCustomerSessionToken({
      userId: customer.id,
      email: customer.email,
      name: customer.name,
      avatarUrl: customer.avatarUrl,
    });

    const res = NextResponse.redirect(new URL(returnTo, appUrl));
    res.cookies.set({
      ...buildCustomerCookieOptions(request),
      value: sessionToken,
    });
    res.cookies.delete("rawnaq_oauth_state");
    return res;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(new URL(returnTo, appUrl));
  }
}
