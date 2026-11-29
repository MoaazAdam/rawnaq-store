export const DEPARTMENTS = [
  { key: "MEN", label: "ملابس رجالي", description: "قمصان، بناطيل، وتصاميم كلاسيك وكاجوال" },
  { key: "WOMEN", label: "ملابس حريمي", description: "عبايات راقية، دريسات، وبلوزات أنيقة" },
  { key: "KIDS", label: "ملابس أطفال", description: "أطقم قطنية مريحة وأنيقة لكل الأعمار" },
  { key: "FURNISHINGS", label: "مفروشات راقية", description: "أطقم سراير قطن مصري، ألحفة فندقية، وفوط فاخرة" },
  { key: "FOOTWEAR", label: "أحذية", description: "أحذية جلدية كلاسيك، سنيكرز، وصنادل مريحة" },
] as const;

export type DepartmentKey = (typeof DEPARTMENTS)[number]["key"];

export const DEPARTMENT_LABEL_MAP: Record<string, string> = Object.fromEntries(
  DEPARTMENTS.map((d) => [d.key, d.label])
);

export const CATEGORY_SUGGESTIONS: Record<DepartmentKey, string[]> = {
  MEN: ["قميص", "بنطلون", "تيشيرت بولو", "جاكيت", "بيجامة رجالي"],
  WOMEN: ["عباية", "دريس", "بلوزة", "بنطلون حريمي", "طرحة"],
  KIDS: ["طقم أطفال", "فستان بناتي", "تيشيرت أطفال", "بنطلون أطفال"],
  FURNISHINGS: ["أطقم مفروشات", "لحاف فندقي", "ملاية سرير", "طقم فوط", "بطانية"],
  FOOTWEAR: ["حذاء كلاسيك", "سنيكرز", "صندل", "حذاء كاجوال"],
};

export const SIZING_SYSTEMS = [
  {
    key: "LETTERS",
    label: "مقاسات بالحروف (S, M, L, XL, XXL)",
    presets: ["S", "M", "L", "XL", "XXL", "3XL"],
  },
  {
    key: "NUMERIC",
    label: "مقاسات رقمية (أحذية / أرقام)",
    presets: ["38", "39", "40", "41", "42", "43", "44", "45"],
  },
  {
    key: "SMALL_NUMERIC",
    label: "مقاسات أرقام صغيرة (1, 2, 3, 4)",
    presets: ["1", "2", "3", "4", "5", "6"],
  },
  {
    key: "ONE_SIZE",
    label: "مقاس موحد / أبعاد مفروشات",
    presets: ["مقاس موحد", "أوفر سايز", "مقاس سرير كبير", "مقاس سرير أطفال"],
  },
  {
    key: "CUSTOM",
    label: "مقاسات مخصصة",
    presets: [],
  },
] as const;

export type SizingTypeKey = (typeof SIZING_SYSTEMS)[number]["key"];

export const PICKUP_STATUSES = [
  { key: "NEW", label: "جديد", badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30" },
  { key: "READY_FOR_PICKUP", label: "جاهز للاستلام", badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  { key: "PICKED_UP", label: "تم الاستلام", badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  { key: "CANCELLED", label: "ملغي", badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30" },
] as const;

export const DELIVERY_STATUSES = [
  { key: "PREPARING", label: "قيد التجهيز", badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30" },
  { key: "OUT_FOR_DELIVERY", label: "خرج للتوصيل", badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  { key: "DELIVERED", label: "تم التوصيل", badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  { key: "CANCELLED", label: "ملغي", badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30" },
] as const;

export const ALL_ORDER_STATUS_MAP: Record<string, { label: string; badgeClass: string }> = Object.fromEntries(
  [...PICKUP_STATUSES, ...DELIVERY_STATUSES].map((s) => [s.key, { label: s.label, badgeClass: s.badgeClass }])
);
