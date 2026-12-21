export type Locale = "ar" | "en";

export const LOCALE_COOKIE = "rawnaq_locale";
export const ADMIN_LOCALE_COOKIE = "rawnaq_admin_locale";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "ar" || value === "en";
}

export const DEPARTMENT_TRANSLATIONS: Record<
  string,
  { ar: { label: string; description: string }; en: { label: string; description: string } }
> = {
  MEN: {
    ar: { label: "ملابس رجالي", description: "قمصان، بناطيل، وتصاميم كلاسيك وكاجوال" },
    en: { label: "Men's Wear", description: "Shirts, chinos, classic & casual tailoring" },
  },
  WOMEN: {
    ar: { label: "ملابس حريمي", description: "عبايات راقية، دريسات، وبلوزات أنيقة" },
    en: { label: "Women's Wear", description: "Luxury abayas, dresses & modest elegance" },
  },
  KIDS: {
    ar: { label: "ملابس أطفال", description: "أطقم قطنية مريحة وأنيقة لكل الأعمار" },
    en: { label: "Kids' Wear", description: "Soft cotton outfits designed for everyday play" },
  },
  FURNISHINGS: {
    ar: { label: "مفروشات راقية", description: "أطقم سراير قطن مصري، ألحفة فندقية، وفوط فاخرة" },
    en: { label: "Home & Bedding", description: "Egyptian cotton bedding & hotel-grade duvets" },
  },
  FOOTWEAR: {
    ar: { label: "أحذية", description: "أحذية جلدية كلاسيك، سنيكرز، وصنادل مريحة" },
    en: { label: "Footwear", description: "Classic leather shoes & everyday sneakers" },
  },
};

export const DEMO_PRODUCT_TRANSLATIONS: Record<
  string,
  { titleEn: string; descriptionEn: string; categoryEn: string; titleAr?: string; descriptionAr?: string }
> = {
  // --- MEN (4) ---
  "mens-egyptian-cotton-shirt-classic": {
    titleEn: "Men's Luxury Egyptian Cotton Shirt - Classic White",
    descriptionEn:
      "Tailored men's dress shirt crafted from 100% long-staple Egyptian cotton with a breathable, crisp finish for formal and everyday wear.",
    categoryEn: "Shirt",
  },
  "mens-gabardine-chino-pants": {
    titleEn: "Men's Slim-Fit Gabardine Chino Trousers - Sand",
    descriptionEn:
      "Stretch-comfort gabardine chino trousers with balanced tailoring, ideal for office days and evening outings.",
    categoryEn: "Trousers",
  },
  "mens-pique-polo-shirt": {
    titleEn: "Men's Cotton Piqué Polo Shirt - Forest Green",
    descriptionEn:
      "Breathable combed cotton piqué polo shirt with ribbed collar and clean silhouette, ideal for smart-casual weekends.",
    categoryEn: "Polo Shirt",
  },
  "mens-minimal-casual-jacket": {
    titleEn: "Men's Minimalist Casual Overshirt Jacket - Taupe",
    descriptionEn:
      "Structured cotton-twill overshirt jacket with matte tonal buttons and relaxed layering fit for transitional weather.",
    categoryEn: "Jacket",
  },
  // --- WOMEN (4) ---
  "womens-luxury-crepe-abaya": {
    titleEn: "Women's Luxury Crepe Abaya with Bronze Embroidery",
    descriptionEn:
      "Elegant modest abaya crafted from royal crepe fabric in warm champagne-taupe with delicate bronze cuff embroidery.",
    categoryEn: "Abaya",
  },
  "womens-linen-midi-dress": {
    titleEn: "Women's Flowy Linen Midi Dress - Ivory",
    descriptionEn:
      "Breezy pure linen midi dress with a flattering waist tie and airy drape designed for warm days and refined outings.",
    categoryEn: "Dress",
  },
  "womens-satin-draped-blouse": {
    titleEn: "Women's Soft Satin Draped Blouse - Champagne",
    descriptionEn:
      "Lustrous matte-satin blouse with delicate cuffs and effortless drape that pairs seamlessly with tailored trousers.",
    categoryEn: "Blouse",
  },
  "womens-wide-leg-trousers": {
    titleEn: "Women's Tailored Wide-Leg Trousers - Espresso",
    descriptionEn:
      "High-waisted wide-leg crepe trousers with crisp front pleats offering fluid movement from office to evening.",
    categoryEn: "Women's Pants",
  },
  // --- KIDS (3) ---
  "kids-cotton-two-piece-set": {
    titleEn: "Kids' Soft 2-Piece Cotton Outfit (Olive & Beige)",
    descriptionEn:
      "Comfortable two-piece cotton set featuring an olive crewneck sweatshirt and relaxed beige joggers, gentle on kids' skin.",
    categoryEn: "Kids Set",
  },
  "kids-girls-summer-dress": {
    titleEn: "Girls' Floral Cotton Summer Dress - Peach Ivory",
    descriptionEn:
      "Lightweight 100% cotton dress with delicate flutter sleeves and soft lining crafted for active summer play.",
    categoryEn: "Girls Dress",
  },
  "kids-fleece-zip-hoodie": {
    titleEn: "Kids' Cozy Brushed Cotton Hoodie - Oatmeal",
    descriptionEn:
      "Warm brushed cotton hoodie with durable cuffs and soft jersey-lined hood for chilly mornings and school days.",
    categoryEn: "Kids Hoodie",
  },
  // --- FURNISHINGS (3) ---
  "luxury-hotel-duvet-quilt": {
    titleEn: "Luxury Hotel Cotton Sateen Duvet Set (6 Pieces)",
    descriptionEn:
      "Hotel-grade 100% Egyptian cotton sateen bedding set with subtle bronze border embroidery for a refined bedroom aesthetic.",
    categoryEn: "Duvet Set",
  },
  "egyptian-cotton-towel-set": {
    titleEn: "Egyptian Cotton Spa Towel Set (4 Pieces) - Sand",
    descriptionEn:
      "Plush 650 GSM combed Egyptian cotton towel set offering rapid absorption and lasting softness wash after wash.",
    categoryEn: "Towel Set",
  },
  "sateen-fitted-bed-sheet-set": {
    titleEn: "Silky Cotton Sateen Bed Sheet Set (4 Pieces) - Pearl",
    descriptionEn:
      "400-thread-count breathable cotton sateen sheet set featuring deep pockets and subtle double-stitch edging.",
    categoryEn: "Bed Sheet",
  },
  // --- FOOTWEAR (4) ---
  "minimalist-everyday-sneakers": {
    titleEn: "Minimalist Everyday Casual Sneakers - Warm Camel",
    descriptionEn:
      "Lightweight everyday sneakers with cushioned anatomical soles and durable suede-canvas trim for all-day comfort.",
    categoryEn: "Sneakers",
  },
  "classic-leather-derby-shoes": {
    titleEn: "Classic Hand-Finished Leather Derby Shoes - Dark Brown",
    descriptionEn:
      "Full-grain calfskin derby shoes with cushioned leather insoles and stitched rubber outsole for formal elegance.",
    categoryEn: "Classic Shoes",
  },
  "comfort-leather-summer-sandals": {
    titleEn: "Comfort Anatomical Summer Sandals - Tan",
    descriptionEn:
      "Ergonomic cork-cushion sandals wrapped in soft leather straps built for effortless walking on warm days.",
    categoryEn: "Sandals",
  },
  "suede-penny-loafers": {
    titleEn: "Smart-Casual Suede Penny Loafers - Warm Taupe",
    descriptionEn:
      "Supple Italian-style suede loafers with flexible driving sole that transitions effortlessly from day to night.",
    categoryEn: "Casual Shoes",
  },
};

const CATEGORY_EN_MAP: Record<string, string> = {
  "قميص": "Shirt",
  "بنطلون": "Trousers",
  "تيشيرت بولو": "Polo Shirt",
  "جاكيت": "Jacket",
  "بيجامة رجالي": "Men's Pajamas",
  "عباية": "Abaya",
  "دريس": "Dress",
  "بلوزة": "Blouse",
  "بنطلون حريمي": "Women's Pants",
  "طرحة": "Hijab",
  "طقم أطفال": "Kids Set",
  "فستان بناتي": "Girls Dress",
  "تيشيرت أطفال": "Kids T-Shirt",
  "بنطلون أطفال": "Kids Pants",
  "أطقم مفروشات": "Bedding Sets",
  "طقم لحاف": "Duvet Set",
  "لحاف فندقي": "Hotel Duvet",
  "ملاية سرير": "Bed Sheet",
  "طقم فوط": "Towel Set",
  "بطانية": "Blanket",
  "حذاء كلاسيك": "Classic Shoes",
  "سنيكرز": "Sneakers",
  "صندل": "Sandals",
  "حذاء كاجوال": "Casual Shoes",
};

const COLOR_EN_MAP: Record<string, string> = {
  "أبيض ناصع": "Pure White",
  "أزرق سماوي": "Sky Blue",
  "كحلي": "Navy",
  "كحلي داكن": "Dark Navy",
  "بيج رملي": "Sand Beige",
  "رمادي فحمي": "Charcoal Gray",
  "شامبين دافئ": "Warm Champagne",
  "أسود فاحم": "Jet Black",
  "زيتي × بيج": "Olive & Beige",
  "سماوي × رمادي": "Sky Blue & Gray",
  "أبيض × برونزي": "White & Bronze",
  "كريمي دافئ": "Warm Cream",
  "جملي دافئ": "Warm Camel",
  "أسود × أبيض": "Black & White",
};

const AREA_EN_MAP: Record<string, string> = {
  "مدينة نصر": "Nasr City",
  "مصر الجديدة": "Heliopolis",
  "التجمع الخامس": "New Cairo",
};

export function translateCategory(cat: string, locale: Locale): string {
  if (locale === "ar") return cat;
  return CATEGORY_EN_MAP[cat] || cat;
}

export function translateColor(color: string, locale: Locale): string {
  if (locale === "ar") return color;
  return COLOR_EN_MAP[color] || color;
}

export function translateArea(area: string, locale: Locale): string {
  if (locale === "ar") return area;
  return AREA_EN_MAP[area] || area;
}

export function localizeProduct(
  product: { slug: string; title: string; description: string; categoryType: string },
  locale: Locale
) {
  if (locale === "ar") return product;
  const match = DEMO_PRODUCT_TRANSLATIONS[product.slug];
  return {
    title: match?.titleEn || product.title,
    description: match?.descriptionEn || product.description,
    categoryType: match?.categoryEn || translateCategory(product.categoryType, locale),
  };
}

export function formatCurrency(amount: number, locale: Locale, arLabel = "ج.م"): string {
  const num = amount.toLocaleString(locale === "ar" ? "ar-EG" : "en-US");
  return `${num} ${locale === "ar" ? arLabel : "EGP"}`;
}

export function getCurrencyLabel(locale: Locale, arLabel = "ج.م"): string {
  return locale === "ar" ? arLabel : "EGP";
}

export const ORDER_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  NEW: { ar: "جديد", en: "New" },
  READY_FOR_PICKUP: { ar: "جاهز للاستلام", en: "Ready for Pickup" },
  PICKED_UP: { ar: "تم الاستلام", en: "Picked Up" },
  PREPARING: { ar: "قيد التجهيز", en: "Preparing" },
  OUT_FOR_DELIVERY: { ar: "خرج للتوصيل", en: "Out for Delivery" },
  DELIVERED: { ar: "تم التوصيل", en: "Delivered" },
  CANCELLED: { ar: "ملغي", en: "Cancelled" },
};

export const UI_STRINGS = {
  ar: {
    brandShort: "رَونق",
    brandTagline: "للأزياء والمفروشات",
    brandFull: "رَونق — Rawnaq",
    allProducts: "كل المنتجات",
    allDepartments: "كل الأقسام",
    trackOrder: "متابعة طلب",
    trackOrderFull: "متابعة حالة الطلب",
    cart: "السلة",
    shoppingCart: "سلة المشتريات",
    emptyCartTitle: "سلتك فارغة حالياً",
    emptyCartDesc: "تصفح أقسام المتجر واختر المقاس واللون المناسبين لإضافتهما إلى سلتك بسهولة.",
    browseProducts: "تصفح المنتجات",
    size: "المقاس",
    color: "اللون",
    subtotal: "المجموع الفرعي",
    checkout: "إتمام الطلب",
    continueShopping: "متابعة التسوق",
    heroTitle1: "أناقة الأسرة والمفروشات الراقية",
    heroTitle2: "بجودة تثق بها وبدون تعقيد",
    heroDesc:
      "تشكيلة مختارة من الملابس الجاهزة (رجالي، حريمي، أطفال)، المفروشات الفندقية الراقية، والأحذية. اختر قطعتك المفضلة واحجزها للاستلام من المحل أو اطلب التوصيل لباب منزلك في خطوة واحدة.",
    browseCollection: "تصفح التشكيلة الآن",
    askWhatsapp: "استفسر عبر واتساب",
    instantShopping: "تسوق فوري بدون تسجيل",
    deliveryInside: "توصيل داخل",
    curatedCollection: "تشكيلة متجددة",
    browseStoreProducts: "تصفح منتجات رَونق",
    searchPlaceholder: "ابحث عن عباية، بنطلون، مفرش، حذاء...",
    inStockOnly: "عرض المتوفر فقط",
    inStockOnlyActive: "المتوفر فقط ✓",
    all: "الكل",
    typeLabel: "النوع:",
    allTypes: "كل الأنواع",
    inStock: "متوفر",
    outOfStock: "غير متوفر",
    fromPrice: "من",
    viewDetails: "التفاصيل",
    noMatchingProducts: "لا توجد منتجات مطابقة لبحثك",
    resetFilters: "إعادة ضبط الفلاتر",
    visitUs: "زورونا في",
    whatsappContact: "تواصل واتساب",
    previousOrderTrack: "متابعة طلب سابق",
    footerSummary:
      "تشكيلة منتقاة بعناية من الملابس الجاهزة (رجالي، حريمي، أطفال)، المفروشات الراقية، والأحذية بجودة موثوقة وأسعار واضحة مع حجز فوري في المحل أو توصيل سريع.",
    storeDepartments: "أقسام المتجر",
    branchAndDelivery: "بيانات الفرع والتوصيل",
    workingHours: "مواعيد العمل:",
    deliveryZone: "نطاق التوصيل المتاح:",
    deliveryFee: "رسوم التوصيل:",
    facebookPage: "صفحة فيسبوك",
    allRightsReserved: "جميع الحقوق محفوظة.",
    addToCart: "إضافة إلى السلة",
    unavailableNow: "هذا المنتج غير متوفر حالياً",
    pickupTitle: "حجز في المحل (مجاناً)",
    pickupDesc: "احجز قطعتك واستلمها من فرعنا الرئيسي مجاناً",
    deliveryTitle: "توصيل",
    deliveryDescPrefix: "متاح داخل:",
    maxQtyNote: "الحد الأقصى لطلب هذا المنتج:",
    piecesPerOrder: "قطع في الطلب الواحد.",
    adminPortal: "لوحة الإدارة",
  },
  en: {
    brandShort: "Rawnaq",
    brandTagline: "Fashion & Home",
    brandFull: "Rawnaq — رَونق",
    allProducts: "All Products",
    allDepartments: "All Departments",
    trackOrder: "Track Order",
    trackOrderFull: "Track Order Status",
    cart: "Cart",
    shoppingCart: "Shopping Cart",
    emptyCartTitle: "Your cart is currently empty",
    emptyCartDesc: "Browse our collections and select your preferred size and color to add items.",
    browseProducts: "Browse Products",
    size: "Size",
    color: "Color",
    subtotal: "Subtotal",
    checkout: "Checkout",
    continueShopping: "Continue Shopping",
    heroTitle1: "Timeless Family Fashion & Fine Bedding",
    heroTitle2: "Crafted for Comfort, Built on Trust",
    heroDesc:
      "A curated collection of ready-to-wear fashion (Men, Women, Kids), hotel-grade Egyptian cotton bedding, and footwear. Reserve in-store for free or order fast doorstep delivery in one simple step.",
    browseCollection: "Explore Collection",
    askWhatsapp: "Chat on WhatsApp",
    instantShopping: "Instant guest checkout",
    deliveryInside: "Delivery across",
    curatedCollection: "Curated Selection",
    browseStoreProducts: "Browse Rawnaq Products",
    searchPlaceholder: "Search abaya, chinos, duvet, sneakers...",
    inStockOnly: "In Stock Only",
    inStockOnlyActive: "In Stock Only ✓",
    all: "All",
    typeLabel: "Category:",
    allTypes: "All Types",
    inStock: "In Stock",
    outOfStock: "Out of Stock",
    fromPrice: "From",
    viewDetails: "Details",
    noMatchingProducts: "No products match your current filters",
    resetFilters: "Reset Filters",
    visitUs: "Visit",
    whatsappContact: "WhatsApp",
    previousOrderTrack: "Track an Order",
    footerSummary:
      "Carefully curated ready-to-wear fashion (Men, Women, Kids), luxury bedding, and footwear with transparent pricing, free in-store pickup, and fast local delivery.",
    storeDepartments: "Departments",
    branchAndDelivery: "Branch & Delivery Info",
    workingHours: "Hours:",
    deliveryZone: "Delivery Zones:",
    deliveryFee: "Delivery Fee:",
    facebookPage: "Facebook Page",
    allRightsReserved: "All rights reserved.",
    addToCart: "Add to Cart",
    unavailableNow: "Currently Out of Stock",
    pickupTitle: "In-Store Pickup (Free)",
    pickupDesc: "Reserve your item and pick it up from our main branch",
    deliveryTitle: "Delivery",
    deliveryDescPrefix: "Available in:",
    maxQtyNote: "Maximum order quantity per order:",
    piecesPerOrder: "pieces.",
    adminPortal: "Admin Portal",
  },
} as const;
