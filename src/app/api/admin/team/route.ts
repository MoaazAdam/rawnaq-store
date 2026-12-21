import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, isAdminRole, requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { sanitizeText } from "@/lib/security/validation";

export async function GET() {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const team = await prisma.adminUser.findMany({
    select: { id: true, email: true, name: true, role: true, isActive: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ team });
}

export async function POST(request: Request) {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    name?: string;
    password?: string;
    role?: string;
  };
  const email = (body.email || "").trim().toLowerCase();
  const name = sanitizeText(body.name || "");
  const password = body.password || "";
  const role = isAdminRole(body.role) ? body.role : "ORDER_MANAGER";

  if (!email.includes("@") || name.length < 2 || password.length < 8) {
    return NextResponse.json(
      { error: "يرجى إدخال بريد إلكتروني واسم وكلمة مرور (8 أحرف على الأقل)" },
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(password);
  const created = await prisma.adminUser.create({
    data: { email, name, role, passwordHash, isActive: true },
    select: { id: true, email: true, name: true, role: true, isActive: true, createdAt: true },
  });

  await logAuditEvent({
    session: auth.session,
    action: "TEAM_MEMBER_CREATED",
    entityType: "AdminUser",
    entityId: created.id,
    summary: `Created staff account ${created.email} (${created.role})`,
  });

  return NextResponse.json({ member: created }, { status: 201 });
}
