import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getServerSecurityConfig } from "@/lib/config";

export const ADMIN_SESSION_COOKIE = "tasaheel_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const OTP_TTL_MINUTES = 5;
export const OTP_MAX_ATTEMPTS = 5;

export interface AdminSessionPayload {
  userId: string;
  email: string;
  name: string;
  exp: number;
}

export function isEmailAllowedForAdmin(email: string): boolean {
  const { allowedAdminEmails } = getServerSecurityConfig();
  return allowedAdminEmails.includes(email.trim().toLowerCase());
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(email: string, code: string): string {
  const { otpPepper } = getServerSecurityConfig();
  return crypto
    .createHmac("sha256", otpPepper)
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

export function verifyOtpHash(email: string, submittedCode: string, expectedHash: string): boolean {
  const candidateHash = hashOtpCode(email, submittedCode);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signAdminSessionToken(payload: Omit<AdminSessionPayload, "exp">): string {
  const { authSecret } = getServerSecurityConfig();
  const fullPayload: AdminSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", authSecret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): AdminSessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const { authSecret } = getServerSecurityConfig();
  const expectedSig = crypto.createHmac("sha256", authSecret).update(encoded).digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AdminSessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (!isEmailAllowedForAdmin(parsed.email)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  const session = verifyAdminSessionToken(raw);
  if (!session) return null;

  // Verify user still exists & active in DB
  const user = await prisma.adminUser.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, isActive: true },
  });
  if (!user || !user.isActive || !isEmailAllowedForAdmin(user.email)) {
    return null;
  }
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    exp: session.exp,
  };
}

export async function requireAdminPageSession(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

export function isHttpsRequest(request?: Request): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  if (request) {
    const proto = request.headers.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
    return request.url.startsWith("https://");
  }
  return (process.env.APP_URL || "").startsWith("https://");
}

export function buildAdminCookieOptions(request?: Request) {
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
