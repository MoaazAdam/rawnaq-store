import { NextResponse } from "next/server";
import { getServerSecurityConfig } from "@/lib/config";
import {
  getCustomerSession,
  isGoogleOAuthConfigured,
} from "@/lib/security/customer-auth";

export async function GET() {
  const customer = await getCustomerSession();
  const { demoMode } = getServerSecurityConfig();

  return NextResponse.json({
    customer,
    googleConfigured: isGoogleOAuthConfigured(),
    demoMode,
  });
}
