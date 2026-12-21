import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/security/customer-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { customerUserId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.notification.count({
      where: { customerUserId: session.userId, isRead: false },
    }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    markAllRead?: boolean;
  };

  if (body.markAllRead) {
    await prisma.notification.updateMany({
      where: { customerUserId: session.userId, isRead: false },
      data: { isRead: true },
    });
  } else if (body.id) {
    await prisma.notification.updateMany({
      where: { id: body.id, customerUserId: session.userId },
      data: { isRead: true },
    });
  }

  const unreadCount = await prisma.notification.count({
    where: { customerUserId: session.userId, isRead: false },
  });

  return NextResponse.json({ ok: true, unreadCount });
}
