export const ADMIN_ROLES = ["SUPER_ADMIN", "ORDER_MANAGER", "INVENTORY_MANAGER"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isAdminRole(value: string | undefined | null): value is AdminRole {
  return Boolean(value && (ADMIN_ROLES as readonly string[]).includes(value));
}

export function normalizeAdminRole(value: string | undefined | null): AdminRole {
  return isAdminRole(value) ? value : "SUPER_ADMIN";
}

export const ADMIN_ROLE_LABELS: Record<AdminRole, { ar: string; en: string }> = {
  SUPER_ADMIN: { ar: "مدير عام", en: "Super Admin" },
  ORDER_MANAGER: { ar: "مسؤول طلبات ومرتجعات", en: "Order Manager" },
  INVENTORY_MANAGER: { ar: "مسؤول مخزون ومنتجات", en: "Inventory Manager" },
};
