import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { isActive?: boolean; bookingPhone?: string };

  if (body.isActive === false) {
    const activeCount = await prisma.branch.count({ where: { isActive: true } });
    const target = await prisma.branch.findUnique({ where: { id }, select: { isActive: true } });
    if (target?.isActive && activeCount <= 1) {
      return NextResponse.json(
        { error: "لا يمكن تعطيل آخر فرع نشط في المتجر. يجب وجود فرع نشط واحد على الأقل." },
        { status: 400 }
      );
    }
  }

  const branch = await prisma.branch.update({
    where: { id },
    data: {
      ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
      ...(typeof body.bookingPhone === "string" ? { bookingPhone: body.bookingPhone.trim() } : {}),
    },
  });
  await logAuditEvent({
    session: auth.session,
    action: "BRANCH_UPDATED",
    entityType: "Branch",
    entityId: id,
    summary: `Updated branch "${branch.nameEn}"`,
  });
  return NextResponse.json({ branch });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;

  const totalCount = await prisma.branch.count();
  if (totalCount <= 1) {
    return NextResponse.json(
      { error: "لا يمكن حذف آخر فرع في المتجر. يجب أن يبقى فرع واحد على الأقل." },
      { status: 400 }
    );
  }

  const existing = await prisma.branch.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "الفرع غير موجود" }, { status: 404 });
  }

  await prisma.branch.delete({ where: { id } });
  await logAuditEvent({
    session: auth.session,
    action: "BRANCH_DELETED",
    entityType: "Branch",
    entityId: id,
    summary: `Deleted branch "${existing.nameEn}"`,
  });
  return NextResponse.json({ ok: true });
}
