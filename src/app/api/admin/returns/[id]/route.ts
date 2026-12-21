import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { restoreVariantStock } from "@/lib/inventory";
import { createCustomerNotification } from "@/lib/notifications";
import { sanitizeMultilineText } from "@/lib/security/validation";

const VALID_STATUSES = new Set(["PENDING", "APPROVED", "RECEIVED", "COMPLETED", "REJECTED"]);

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminRole(["SUPER_ADMIN", "ORDER_MANAGER"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as {
    status?: string;
    adminNote?: string;
    restock?: boolean;
  };

  if (body.status && !VALID_STATUSES.has(body.status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const existing = await prisma.returnRequest.findUnique({
    where: { id },
    include: { order: { select: { referenceCode: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    let didRestock = existing.restocked;
    if (body.restock && !existing.restocked && (body.status === "RECEIVED" || body.status === "COMPLETED")) {
      const items = JSON.parse(existing.itemsJson || "[]") as Array<{
        productId?: string | null;
        currentSize?: string;
        currentColor?: string;
        quantity: number;
      }>;
      await restoreVariantStock(
        items
          .filter((i) => i.productId)
          .map((i) => ({
            productId: i.productId as string,
            size: i.currentSize || "",
            color: i.currentColor || "",
            quantity: i.quantity || 1,
          })),
        tx
      );
      didRestock = true;
    }

    const req = await tx.returnRequest.update({
      where: { id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(typeof body.adminNote === "string"
          ? { adminNote: sanitizeMultilineText(body.adminNote) }
          : {}),
        restocked: didRestock,
      },
    });

    if (body.status && body.status !== existing.status) {
      await createCustomerNotification(
        {
          customerUserId: existing.customerUserId,
          orderId: existing.orderId,
          type: "RETURN_UPDATE",
          titleAr: "تحديث على طلب الإرجاع/الاستبدال",
          titleEn: "Update on your return/exchange request",
          bodyAr: `تم تحديث حالة طلبك رقم ${existing.referenceCode} إلى: ${body.status}.`,
          bodyEn: `Your return request ${existing.referenceCode} is now: ${body.status}.`,
          href: "/orders?tab=returns",
        },
        tx
      );
    }

    return req;
  });

  await logAuditEvent({
    session: auth.session,
    action: "RETURN_UPDATED",
    entityType: "ReturnRequest",
    entityId: id,
    summary: `Updated return ${existing.referenceCode} status=${updated.status} restocked=${updated.restocked}`,
  });

  return NextResponse.json({ returnRequest: updated });
}
