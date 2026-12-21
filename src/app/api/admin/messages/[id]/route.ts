import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { sanitizeMultilineText } from "@/lib/security/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminRole(["SUPER_ADMIN", "ORDER_MANAGER"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { status?: string; adminReplyNote?: string };
  const valid = new Set(["NEW", "IN_PROGRESS", "RESOLVED"]);
  const updated = await prisma.contactMessage.update({
    where: { id },
    data: {
      ...(body.status && valid.has(body.status) ? { status: body.status } : {}),
      ...(typeof body.adminReplyNote === "string"
        ? { adminReplyNote: sanitizeMultilineText(body.adminReplyNote) }
        : {}),
    },
  });
  await logAuditEvent({
    session: auth.session,
    action: "CONTACT_MESSAGE_UPDATED",
    entityType: "ContactMessage",
    entityId: id,
    summary: `Updated contact message status to ${updated.status}`,
  });
  return NextResponse.json({ message: updated });
}
