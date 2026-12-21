import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";
import { getPublicStoreConfig, getServerSecurityConfig } from "@/lib/config";
import { contactMessageSchema, verifySameOrigin } from "@/lib/security/validation";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مسموح به" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "تم إرسال عدة رسائل خلال وقت قصير. يرجى المحاولة لاحقاً." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "صيغة البيانات غير صالحة" }, { status: 400 });
  }

  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "يرجى مراجعة بيانات الرسالة";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const created = await prisma.contactMessage.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: "NEW",
    },
  });

  // Optional SMTP forwarding when SMTP_* vars are configured in production
  const { smtp } = getServerSecurityConfig();
  if (smtp.user && smtp.pass) {
    try {
      const storeConfig = getPublicStoreConfig();
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: { user: smtp.user, pass: smtp.pass },
      });
      await transporter.sendMail({
        from: smtp.from,
        to: smtp.user,
        replyTo: parsed.data.email || undefined,
        subject: `[رسالة جديدة — ${storeConfig.shortName}] ${parsed.data.subject}`,
        text: `الاسم: ${parsed.data.name}\nالهاتف: ${parsed.data.phone}\nالبريد: ${parsed.data.email || "—"}\nالموضوع: ${parsed.data.subject}\n\n${parsed.data.message}`,
      });
    } catch (err) {
      console.error("Optional SMTP forwarding failed for contact message:", err);
    }
  }

  return NextResponse.json({ id: created.id, ok: true }, { status: 201 });
}
