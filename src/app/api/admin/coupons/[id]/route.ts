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
  const body = (await request.json().catch(() => ({}))) as { isActive?: boolean };
  const updated = await prisma.coupon.update({
    where: { id },
    data: { isActive: Boolean(body.isActive) },
  });
  await logAuditEvent({
    session: auth.session,
    action: "COUPON_UPDATED",
    entityType: "Coupon",
    entityId: id,
    summary: `Updated coupon ${updated.code} isActive=${updated.isActive}`,
  });
  return NextResponse.json({ coupon: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.coupon.delete({ where: { id } });
  await logAuditEvent({
    session: auth.session,
    action: "COUPON_DELETED",
    entityType: "Coupon",
    entityId: id,
    summary: `Deleted coupon ${existing.code}`,
  });
  return NextResponse.json({ ok: true });
}
