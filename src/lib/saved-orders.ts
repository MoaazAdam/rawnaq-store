export interface SavedClientOrder {
  referenceCode: string;
  customerPhone: string;
  savedAt: string;
}

const SAVED_ORDERS_KEY = "tasaheel_orders_v1";

export function getSavedClientOrders(): SavedClientOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedClientOrder[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (o) =>
        o &&
        typeof o.referenceCode === "string" &&
        typeof o.customerPhone === "string"
    );
  } catch {
    return [];
  }
}

export function saveClientOrder(referenceCode: string, customerPhone: string): void {
  if (typeof window === "undefined") return;
  const code = referenceCode.trim().toUpperCase();
  const phone = customerPhone.trim();
  if (!code || !phone) return;

  const existing = getSavedClientOrders().filter(
    (o) => o.referenceCode.toUpperCase() !== code
  );
  const next: SavedClientOrder[] = [
    { referenceCode: code, customerPhone: phone, savedAt: new Date().toISOString() },
    ...existing,
  ].slice(0, 20);

  try {
    localStorage.setItem(SAVED_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function removeSavedClientOrder(referenceCode: string): void {
  if (typeof window === "undefined") return;
  const code = referenceCode.trim().toUpperCase();
  const next = getSavedClientOrders().filter(
    (o) => o.referenceCode.toUpperCase() !== code
  );
  try {
    localStorage.setItem(SAVED_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
