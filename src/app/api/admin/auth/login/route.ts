import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  generateSixDigitOtp,
  hashOtpCode,
  isEmailAllowedForAdmin,
  OTP_TTL_MINUTES,
  verifyPassword,
} from "@/lib/security/auth";
import { sendAdminOtpEmail } from "@/lib/security/mailer";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { verifySameOrigin } from "@/lib/security/validation";
import { getServerSecurityConfig } from "@/lib/config";

const loginSchema = z.object({
  email: z.string().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(6, "كلمة المرور مطلوبة"),
});

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`admin-login:${ip}`, 8, 10 * 60);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `تم تجاوز محاولات تسجيل الدخول. يرجى المحاولة بعد ${limit.retryAfterSeconds} ثانية.`,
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات الدخول غير صالحة" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const genericError = "بيانات الدخول غير صحيحة أو البريد غير مصرح له.";

  if (!isEmailAllowedForAdmin(email)) {
    return NextResponse.json({ error: genericError }, { status: 401 });
  }

  const adminUser = await prisma.adminUser.findUnique({
    where: { email },
  });

  if (!adminUser || !adminUser.isActive) {
    return NextResponse.json({ error: genericError }, { status: 401 });
  }

  const passwordValid = await verifyPassword(parsed.data.password, adminUser.passwordHash);
  if (!passwordValid) {
    return NextResponse.json({ error: genericError }, { status: 401 });
  }

  // Invalidate previous unused OTPs for this admin email
  await prisma.adminOtp.updateMany({
    where: { email, usedAt: null },
    data: { usedAt: new Date() },
  });

  const code = generateSixDigitOtp();
  const codeHash = hashOtpCode(email, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  const otpRecord = await prisma.adminOtp.create({
    data: {
      email,
      codeHash,
      expiresAt,
    },
  });

  const { demoMode } = getServerSecurityConfig();

  if (!demoMode) {
    try {
      await sendAdminOtpEmail(email, code);
    } catch (err) {
      console.error("Failed to send 2FA OTP email:", err);
      await prisma.adminOtp.delete({ where: { id: otpRecord.id } }).catch(() => undefined);
      return NextResponse.json(
        {
          error:
            "تعذر إرسال رمز التحقق إلى بريدك الإلكتروني. يرجى التحقق من إعدادات SMTP في الخادم.",
        },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    expiresInMinutes: OTP_TTL_MINUTES,
    ...(demoMode ? { demoOtp: code } : {}),
    message: demoMode
      ? "وضع العرض التجريبي: تم توليد رمز التحقق (OTP) وعرضه أدناه للتجربة."
      : "تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني.",
  });
}
