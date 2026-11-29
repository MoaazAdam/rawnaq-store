import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  buildAdminCookieOptions,
  isEmailAllowedForAdmin,
  OTP_MAX_ATTEMPTS,
  signAdminSessionToken,
  verifyOtpHash,
} from "@/lib/security/auth";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { verifySameOrigin } from "@/lib/security/validation";

const verifySchema = z.object({
  email: z.string().email("البريد الإلكتروني غير صالح"),
  code: z.string().regex(/^\d{6}$/, "رمز التحقق يجب أن يتكون من 6 أرقام"),
});

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`admin-otp:${ip}`, 10, 10 * 60);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `تم تجاوز محاولات التحقق. يرجى المحاولة بعد ${limit.retryAfterSeconds} ثانية.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات الطلب غير صالحة" }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "الرمز غير صالح" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  if (!isEmailAllowedForAdmin(email)) {
    return NextResponse.json({ error: "رمز التحقق غير صحيح" }, { status: 401 });
  }

  const otpRecord = await prisma.adminOtp.findFirst({
    where: {
      email,
      usedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord || otpRecord.expiresAt <= new Date()) {
    return NextResponse.json(
      { error: "انتهت صلاحية رمز التحقق أو غير موجود. يرجى طلب رمز جديد." },
      { status: 401 }
    );
  }

  if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: "تم استنفاد عدد المحاولات المسموحة لهذا الرمز. أعد تسجيل الدخول." },
      { status: 429 }
    );
  }

  const isMatch = verifyOtpHash(email, parsed.data.code, otpRecord.codeHash);
  if (!isMatch) {
    await prisma.adminOtp.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });
    return NextResponse.json({ error: "رمز التحقق غير صحيح" }, { status: 401 });
  }

  const adminUser = await prisma.adminUser.findUnique({
    where: { email },
  });
  if (!adminUser || !adminUser.isActive) {
    return NextResponse.json({ error: "حساب الإدارة غير مفعل" }, { status: 401 });
  }

  await prisma.adminOtp.update({
    where: { id: otpRecord.id },
    data: { usedAt: new Date() },
  });

  const token = signAdminSessionToken({
    userId: adminUser.id,
    email: adminUser.email,
    name: adminUser.name,
  });

  const response = NextResponse.json({
    ok: true,
    admin: {
      email: adminUser.email,
      name: adminUser.name,
    },
  });

  const cookieOpts = buildAdminCookieOptions(request);
  response.cookies.set(cookieOpts.name, token, cookieOpts);
  return response;
}
