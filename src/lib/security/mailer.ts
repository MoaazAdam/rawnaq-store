import nodemailer from "nodemailer";
import { getPublicStoreConfig, getServerSecurityConfig } from "@/lib/config";
import { OTP_TTL_MINUTES } from "./auth";

export async function sendAdminOtpEmail(recipientEmail: string, code: string): Promise<void> {
  const { smtp } = getServerSecurityConfig();
  const { storeName } = getPublicStoreConfig();

  if (!smtp.user || !smtp.pass) {
    throw new Error("إعدادات البريد الإلكتروني (SMTP) غير مكتملة في ملف .env");
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });

  const html = `
    <div dir="rtl" lang="ar" style="font-family: Tahoma, Arial, sans-serif; background:#fdfaff; padding:24px; color:#1a151d;">
      <div style="max-width:520px; margin:0 auto; background:#ffffff; border:1px solid #eadced; border-radius:14px; padding:28px;">
        <h2 style="margin:0 0 8px; font-size:20px; color:#1a151d;">${storeName}</h2>
        <p style="margin:0 0 20px; font-size:14px; color:#6b5d70;">رمز التحقق الثنائي (2FA) للدخول إلى لوحة الإدارة</p>
        <div style="background:#faeafa; border:1px dashed #c720bd; border-radius:10px; padding:18px; text-align:center; margin-bottom:20px;">
          <span style="font-size:32px; font-weight:700; letter-spacing:8px; color:#1a151d; font-family:monospace;">${code}</span>
        </div>
        <p style="margin:0 0 8px; font-size:13px; color:#423646;">
          هذا الرمز صالح لمدة <strong>${OTP_TTL_MINUTES} دقائق</strong> فقط ولا يُستخدم إلا مرة واحدة.
        </p>
        <p style="margin:0; font-size:12px; color:#6b5d70;">
          إذا لم تطلب تسجيل الدخول، يرجى تجاهل هذه الرسالة وتغيير كلمة المرور فوراً.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: smtp.from,
    to: recipientEmail,
    subject: `رمز التحقق للدخول إلى لوحة الإدارة — ${storeName}`,
    text: `رمز التحقق الخاص بك للدخول إلى لوحة إدارة ${storeName} هو: ${code}\nصالح لمدة ${OTP_TTL_MINUTES} دقائق.`,
    html,
  });
}
