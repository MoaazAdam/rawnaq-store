import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRole, requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { role?: string; isActive?: boolean };
  const updated = await prisma.adminUser.update({
    where: { id },
    data: {
      ...(body.role && isAdminRole(body.role) ? { role: body.role } : {}),
      ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
    },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });
  await logAuditEvent({
    session: auth.session,
    action: "TEAM_MEMBER_UPDATED",
    entityType: "AdminUser",
    entityId: id,
    summary: `Updated staff ${updated.email}: role=${updated.role}, active=${updated.isActive}`,
  });
  return NextResponse.json({ member: updated });
}
