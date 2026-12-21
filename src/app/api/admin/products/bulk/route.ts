import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { verifySameOrigin } from "@/lib/security/validation";
import { DEPARTMENTS } from "@/lib/constants";

const deptKeys = DEPARTMENTS.map((d) => d.key) as [string, ...string[]];

const bulkSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("SET_STOCK"),
    productIds: z.array(z.string().min(1)).min(1),
    inStock: z.boolean(),
  }),
  z.object({
    action: z.literal("MOVE_DEPARTMENT"),
    productIds: z.array(z.string().min(1)).min(1),
    department: z.enum(deptKeys),
  }),
  z.object({
    action: z.literal("APPLY_DISCOUNT"),
    productIds: z.array(z.string().min(1)).min(1),
    percent: z.coerce.number().int().min(1).max(80),
  }),
  z.object({
    action: z.literal("CLEAR_DISCOUNT"),
    productIds: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    action: z.literal("DELETE"),
    productIds: z.array(z.string().min(1)).min(1),
  }),
]);

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const auth = await requireAdminRole(["SUPER_ADMIN", "INVENTORY_MANAGER"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  const parsed = bulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات الإجراء الجماعي غير صالحة" },
      { status: 400 }
    );
  }

  const { action, productIds } = parsed.data;

  if (action === "SET_STOCK") {
    await prisma.product.updateMany({
      where: { id: { in: productIds } },
      data: { inStock: parsed.data.inStock },
    });
    await logAuditEvent({
      session: auth.session,
      action: "BULK_STOCK_UPDATED",
      entityType: "Product",
      summary: `Bulk set inStock=${parsed.data.inStock} for ${productIds.length} products`,
    });
  } else if (action === "MOVE_DEPARTMENT") {
    await prisma.product.updateMany({
      where: { id: { in: productIds } },
      data: { department: parsed.data.department },
    });
    await logAuditEvent({
      session: auth.session,
      action: "BULK_DEPARTMENT_MOVED",
      entityType: "Product",
      summary: `Bulk moved ${productIds.length} products to ${parsed.data.department}`,
    });
  } else if (action === "APPLY_DISCOUNT") {
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, price: true, compareAtPrice: true },
    });
    const factor = 1 - parsed.data.percent / 100;
    await prisma.$transaction(
      products.map((p) => {
        const base = p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice : p.price;
        const discounted = Math.max(1, Math.round(base * factor));
        return prisma.product.update({
          where: { id: p.id },
          data: { compareAtPrice: base, price: discounted },
        });
      })
    );
    await logAuditEvent({
      session: auth.session,
      action: "BULK_DISCOUNT_APPLIED",
      entityType: "Product",
      summary: `Applied ${parsed.data.percent}% discount to ${products.length} products`,
    });
  } else if (action === "CLEAR_DISCOUNT") {
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, price: true, compareAtPrice: true },
    });
    await prisma.$transaction(
      products.map((p) =>
        prisma.product.update({
          where: { id: p.id },
          data: {
            price: p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice : p.price,
            compareAtPrice: null,
          },
        })
      )
    );
    await logAuditEvent({
      session: auth.session,
      action: "BULK_DISCOUNT_CLEARED",
      entityType: "Product",
      summary: `Cleared discount on ${products.length} products`,
    });
  } else if (action === "DELETE") {
    await prisma.product.deleteMany({
      where: { id: { in: productIds } },
    });
    await logAuditEvent({
      session: auth.session,
      action: "BULK_PRODUCTS_DELETED",
      entityType: "Product",
      summary: `Bulk deleted ${productIds.length} products`,
    });
  }

  return NextResponse.json({ ok: true, count: productIds.length });
}
