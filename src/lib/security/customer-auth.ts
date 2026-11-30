import crypto from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { getServerSecurityConfig } from "@/lib/config";
import { isHttpsRequest } from "./auth";

export const CUSTOMER_SESSION_COOKIE = "rawnaq_customer_session";
const CUSTOMER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface CustomerSessionPayload {
  userId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  exp: number;
}

export function signCustomerSessionToken(
  payload: Omit<CustomerSessionPayload, "exp">
): string {
  const { authSecret } = getServerSecurityConfig();
  const fullPayload: CustomerSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + CUSTOMER_SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", authSecret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyCustomerSessionToken(
  token: string | undefined
): CustomerSessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const { authSecret } = getServerSecurityConfig();
  const expectedSig = crypto
    .createHmac("sha256", authSecret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as CustomerSessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getCustomerSession(): Promise<CustomerSessionPayload | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  const session = verifyCustomerSessionToken(raw);
  if (!session) return null;

  const user = await prisma.customerUser.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, avatarUrl: true },
  });
  if (!user) return null;

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    exp: session.exp,
  };
}

export function buildCustomerCookieOptions(request?: Request) {
  return {
    name: CUSTOMER_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: CUSTOMER_SESSION_TTL_SECONDS,
  };
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}
