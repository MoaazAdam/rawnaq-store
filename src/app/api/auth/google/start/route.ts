import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getServerSecurityConfig } from "@/lib/config";
import { isHttpsRequest } from "@/lib/security/auth";
import { isGoogleOAuthConfigured } from "@/lib/security/customer-auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawReturnTo = searchParams.get("returnTo") || "/";
  const returnTo = rawReturnTo.startsWith("/") ? rawReturnTo : "/";
  const { appUrl } = getServerSecurityConfig();

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(new URL(`${returnTo}`, appUrl));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const redirectUri = `${appUrl.replace(/\/$/, "")}/api/auth/google/callback`;
  const stateToken = crypto.randomBytes(16).toString("hex");
  const statePayload = Buffer.from(
    JSON.stringify({ state: stateToken, returnTo }),
    "utf8"
  ).toString("base64url");

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("prompt", "select_account");
  authUrl.searchParams.set("state", statePayload);

  const res = NextResponse.redirect(authUrl);
  res.cookies.set({
    name: "rawnaq_oauth_state",
    value: stateToken,
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 600,
  });
  return res;
}
