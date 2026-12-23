import type { Locale } from "@/lib/i18n";

const copy = {
  en: {
    search: "Search", menu: "Menu", account: "Account", close: "Close",
    departments: "Departments", featured: "Featured products", viewAll: "View all",
    filters: "Filters", clear: "Clear all", showResults: "Show results",
    results: "results", minPrice: "Minimum price", maxPrice: "Maximum price",
    invalidRange: "Maximum price must be at least the minimum price.",
    sizeGuide: "Size guide", sizeHelp: "Contact us for help with sizing.",
    previous: "Previous image", next: "Next image", zoom: "Enlarge image",
    service: "Store services", faq: "Frequently asked questions", browse: "Browse products",
    policies: "Policies", navigation: "Navigation",
  },
  ar: {
    search: "بحث", menu: "القائمة", account: "الحساب", close: "إغلاق",
    departments: "الأقسام", featured: "منتجات مميزة", viewAll: "عرض الكل",
    filters: "الفلاتر", clear: "مسح الكل", showResults: "عرض النتائج",
    results: "نتيجة", minPrice: "الحد الأدنى للسعر", maxPrice: "الحد الأقصى للسعر",
    invalidRange: "يجب ألا يقل الحد الأقصى للسعر عن الحد الأدنى.",
    sizeGuide: "دليل المقاسات", sizeHelp: "تواصل معنا للمساعدة في اختيار المقاس.",
    previous: "الصورة السابقة", next: "الصورة التالية", zoom: "تكبير الصورة",
    service: "خدمات المتجر", faq: "الأسئلة الشائعة", browse: "تصفح المنتجات",
    policies: "السياسات", navigation: "التنقل",
  },
} satisfies Record<Locale, Record<string, string>>;

export const storefrontCopy = (locale: Locale) => copy[locale];
