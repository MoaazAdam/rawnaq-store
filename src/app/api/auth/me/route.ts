import { NextResponse } from "next/server";
import { getServerSecurityConfig } from "@/lib/config";
import {
  getCustomerSession,
  isGoogleOAuthConfigured,
} from "@/lib/security/customer-auth";

export async function GET() {
  const customer = await getCustomerSession();
  const { demoMode } = getServerSecurityConfig();
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;

  return NextResponse.json({
    customer,
    googleClientId,
    googleConfigured: isGoogleOAuthConfigured(),
    demoMode,
  });
}
