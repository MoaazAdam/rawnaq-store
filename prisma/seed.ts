if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch {
    // .env optional if environment variables are already set
  }
}
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface SeedProductDef {
  slug: string;
  title: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  department: "MEN" | "WOMEN" | "KIDS" | "FURNISHINGS" | "FOOTWEAR";
  categoryType: string;
  inStock: boolean;
  sizingType: "LETTERS" | "NUMERIC" | "SMALL_NUMERIC" | "ONE_SIZE" | "CUSTOM";
  sizes: string[];
  sizePrices?: Record<string, number>;
  sizeCompareAtPrices?: Record<string, number>;
  colors: Array<{ name: string; hex: string }>;
  imageUrls: string[];
  defaultStock?: number;
}

const SEED_PRODUCTS: SeedProductDef[] = [
  // ===================== MEN (4) =====================
  {
    slug: "mens-egyptian-cotton-shirt-classic",
    title: "Men's Luxury Egyptian Cotton Shirt - Classic White",
    description:
      "Tailored men's dress shirt crafted from 100% long-staple Egyptian cotton with a breathable, crisp finish for formal and everyday wear.",
    price: 580,
    department: "MEN",
    categoryType: "Shirt",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["M", "L", "XL", "XXL"],
    colors: [
      { name: "Pure White", hex: "#F5F5F4" },
      { name: "Sky Blue", hex: "#60A5FA" },
      { name: "Navy", hex: "#1E293B" },
    ],
    imageUrls: [
      "https://res.cloudinary.com/e1pgpnsf/image/upload/v1795990631/tasaheel/seed/6d9a2aa0-3d80-41cb-9f90-9a62426c16b2.jpg",
    ],
    defaultStock: 12,
  },
  {
    slug: "mens-gabardine-chino-pants",
    title: "Men's Slim-Fit Gabardine Chino Trousers - Sand",
    description:
      "Stretch-comfort gabardine chino trousers with balanced tailoring, ideal for office days and evening outings.",
    price: 650,
    department: "MEN",
    categoryType: "Trousers",
    inStock: true,
    sizingType: "NUMERIC",
    sizes: ["30", "32", "34", "36", "38"],
    colors: [
      { name: "Sand Beige", hex: "#D6C5A9" },
      { name: "Dark Navy", hex: "#1E293B" },
      { name: "Charcoal Gray", hex: "#3F3F46" },
    ],
    imageUrls: [
      "https://res.cloudinary.com/e1pgpnsf/image/upload/v1795990646/tasaheel/seed/22bf53d5-7977-4554-ae81-49f112baafa5.jpg",
    ],
    defaultStock: 10,
  },
  {
    slug: "mens-pique-polo-shirt",
    title: "Men's Cotton Piqué Polo Shirt - Forest Green",
    description:
      "Breathable combed cotton piqué polo shirt with ribbed collar and clean silhouette, ideal for smart-casual weekends.",
    price: 420,
    compareAtPrice: 540,
    department: "MEN",
    categoryType: "Polo Shirt",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["M", "L", "XL", "XXL"],
    colors: [
      { name: "Forest Green", hex: "#2F4F4F" },
      { name: "Ivory White", hex: "#F5F2EB" },
      { name: "Charcoal", hex: "#27272A" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894459/rawnaq/products/mens-pique-polo-shirt.jpg"],
    defaultStock: 14,
  },
  {
    slug: "mens-minimal-casual-jacket",
    title: "Men's Minimalist Casual Overshirt Jacket - Taupe",
    description:
      "Structured cotton-twill overshirt jacket with matte tonal buttons and relaxed layering fit for transitional weather.",
    price: 1180,
    department: "MEN",
    categoryType: "Jacket",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["M", "L", "XL", "XXL"],
    colors: [
      { name: "Warm Taupe", hex: "#A89F91" },
      { name: "Espresso", hex: "#3E3229" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894456/rawnaq/products/mens-minimal-casual-jacket.jpg"],
    defaultStock: 8,
  },

  // ===================== WOMEN (4) =====================
  {
    slug: "womens-luxury-crepe-abaya",
    title: "Women's Luxury Crepe Abaya with Bronze Embroidery",
    description:
      "Elegant modest abaya crafted from royal crepe fabric in warm champagne-taupe with delicate bronze cuff embroidery.",
    price: 1250,
    department: "WOMEN",
    categoryType: "Abaya",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: [
      { name: "Warm Champagne", hex: "#D6C5A9" },
      { name: "Jet Black", hex: "#18181B" },
    ],
    imageUrls: [
      "https://res.cloudinary.com/e1pgpnsf/image/upload/v1795990649/tasaheel/seed/4271f42d-1591-4a38-a2cb-97f8a6cebd92.jpg",
    ],
    defaultStock: 9,
  },
  {
    slug: "womens-linen-midi-dress",
    title: "Women's Flowy Linen Midi Dress - Ivory",
    description:
      "Breezy pure linen midi dress with a flattering waist tie and airy drape designed for warm days and refined outings.",
    price: 890,
    compareAtPrice: 1150,
    department: "WOMEN",
    categoryType: "Dress",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Ivory", hex: "#F5F2EB" },
      { name: "Sage Green", hex: "#9CAF88" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894466/rawnaq/products/womens-linen-midi-dress.jpg"],
    defaultStock: 10,
  },
  {
    slug: "womens-satin-draped-blouse",
    title: "Women's Soft Satin Draped Blouse - Champagne",
    description:
      "Lustrous matte-satin blouse with delicate cuffs and effortless drape that pairs seamlessly with tailored trousers.",
    price: 620,
    department: "WOMEN",
    categoryType: "Blouse",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Champagne", hex: "#DFC8B0" },
      { name: "Pearl White", hex: "#FAF8F5" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894468/rawnaq/products/womens-satin-draped-blouse.jpg"],
    defaultStock: 11,
  },
  {
    slug: "womens-wide-leg-trousers",
    title: "Women's Tailored Wide-Leg Trousers - Espresso",
    description:
      "High-waisted wide-leg crepe trousers with crisp front pleats offering fluid movement from office to evening.",
    price: 740,
    department: "WOMEN",
    categoryType: "Women's Pants",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Espresso", hex: "#4A3B32" },
      { name: "Stone Beige", hex: "#D6C5A9" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894471/rawnaq/products/womens-wide-leg-trousers.jpg"],
    defaultStock: 9,
  },

  // ===================== KIDS (3) =====================
  {
    slug: "kids-cotton-two-piece-set",
    title: "Kids' Soft 2-Piece Cotton Outfit (Olive & Beige)",
    description:
      "Comfortable two-piece cotton set featuring an olive crewneck sweatshirt and relaxed beige joggers, gentle on kids' skin.",
    price: 460,
    department: "KIDS",
    categoryType: "Kids Set",
    inStock: true,
    sizingType: "SMALL_NUMERIC",
    sizes: ["1", "2", "3", "4"],
    sizePrices: { "1": 420, "2": 440, "3": 460, "4": 480 },
    colors: [
      { name: "Olive & Beige", hex: "#556B2F" },
      { name: "Sky Blue & Gray", hex: "#60A5FA" },
    ],
    imageUrls: [
      "https://res.cloudinary.com/e1pgpnsf/image/upload/v1795990653/tasaheel/seed/860e3318-249c-4113-9bcc-193230342c4d.jpg",
    ],
    defaultStock: 10,
  },
  {
    slug: "kids-girls-summer-dress",
    title: "Girls' Floral Cotton Summer Dress - Peach Ivory",
    description:
      "Lightweight 100% cotton dress with delicate flutter sleeves and soft lining crafted for active summer play.",
    price: 380,
    compareAtPrice: 490,
    department: "KIDS",
    categoryType: "Girls Dress",
    inStock: true,
    sizingType: "SMALL_NUMERIC",
    sizes: ["2", "3", "4", "5", "6"],
    colors: [
      { name: "Peach Ivory", hex: "#F3D5C1" },
      { name: "Blush Cream", hex: "#EFE0D8" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894454/rawnaq/products/kids-girls-summer-dress.jpg"],
    defaultStock: 12,
  },
  {
    slug: "kids-fleece-zip-hoodie",
    title: "Kids' Cozy Brushed Cotton Hoodie - Oatmeal",
    description:
      "Warm brushed cotton hoodie with durable cuffs and soft jersey-lined hood for chilly mornings and school days.",
    price: 510,
    department: "KIDS",
    categoryType: "Kids Hoodie",
    inStock: true,
    sizingType: "SMALL_NUMERIC",
    sizes: ["2", "3", "4", "5", "6"],
    colors: [
      { name: "Oatmeal", hex: "#D8CEBE" },
      { name: "Slate Navy", hex: "#2C3E50" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894451/rawnaq/products/kids-fleece-zip-hoodie.jpg"],
    defaultStock: 8,
  },

  // ===================== FURNISHINGS (3) =====================
  {
    slug: "luxury-hotel-duvet-quilt",
    title: "Luxury Hotel Cotton Sateen Duvet Set (6 Pieces)",
    description:
      "Hotel-grade 100% Egyptian cotton sateen bedding set with subtle bronze border embroidery for a refined bedroom aesthetic.",
    price: 2450,
    department: "FURNISHINGS",
    categoryType: "Duvet Set",
    inStock: true,
    sizingType: "CUSTOM",
    sizes: ["King 240×260", "Kids 180×220"],
    sizePrices: { "King 240×260": 2450, "Kids 180×220": 1850 },
    colors: [
      { name: "White & Bronze", hex: "#F5F5F4" },
      { name: "Warm Cream", hex: "#EFE6D8" },
    ],
    imageUrls: [
      "https://res.cloudinary.com/e1pgpnsf/image/upload/v1795990657/tasaheel/seed/5540e239-6ec7-4eeb-9068-fa23b72b5a91.jpg",
    ],
    defaultStock: 7,
  },
  {
    slug: "egyptian-cotton-towel-set",
    title: "Egyptian Cotton Spa Towel Set (4 Pieces) - Sand",
    description:
      "Plush 650 GSM combed Egyptian cotton towel set offering rapid absorption and lasting softness wash after wash.",
    price: 780,
    compareAtPrice: 980,
    department: "FURNISHINGS",
    categoryType: "Towel Set",
    inStock: true,
    sizingType: "ONE_SIZE",
    sizes: ["Standard 4-Piece Set"],
    colors: [
      { name: "Warm Sand", hex: "#D6C5A9" },
      { name: "Hotel White", hex: "#FAF8F5" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894446/rawnaq/products/egyptian-cotton-towel-set.jpg"],
    defaultStock: 15,
  },
  {
    slug: "sateen-fitted-bed-sheet-set",
    title: "Silky Cotton Sateen Bed Sheet Set (4 Pieces) - Pearl",
    description:
      "400-thread-count breathable cotton sateen sheet set featuring deep pockets and subtle double-stitch edging.",
    price: 1350,
    department: "FURNISHINGS",
    categoryType: "Bed Sheet",
    inStock: true,
    sizingType: "CUSTOM",
    sizes: ["King 240×260", "Queen 200×220"],
    sizePrices: { "King 240×260": 1350, "Queen 200×220": 1150 },
    colors: [
      { name: "Pearl Ivory", hex: "#F2EFE9" },
      { name: "Dove Gray", hex: "#C2BEB6" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894462/rawnaq/products/sateen-fitted-bed-sheet-set.jpg"],
    defaultStock: 9,
  },

  // ===================== FOOTWEAR (4) =====================
  {
    slug: "minimalist-everyday-sneakers",
    title: "Minimalist Everyday Casual Sneakers - Warm Camel",
    description:
      "Lightweight everyday sneakers with cushioned anatomical soles and durable suede-canvas trim for all-day comfort.",
    price: 890,
    department: "FOOTWEAR",
    categoryType: "Sneakers",
    inStock: true,
    sizingType: "NUMERIC",
    sizes: ["40", "41", "42", "43", "44", "45"],
    colors: [
      { name: "Warm Camel", hex: "#9B7338" },
      { name: "Black & White", hex: "#27272A" },
    ],
    imageUrls: [
      "https://res.cloudinary.com/e1pgpnsf/image/upload/v1795990658/tasaheel/seed/60f2269b-5967-4ed8-b003-fdd02ec0195e.jpg",
    ],
    defaultStock: 10,
  },
  {
    slug: "classic-leather-derby-shoes",
    title: "Classic Hand-Finished Leather Derby Shoes - Dark Brown",
    description:
      "Full-grain calfskin derby shoes with cushioned leather insoles and stitched rubber outsole for formal elegance.",
    price: 1650,
    department: "FOOTWEAR",
    categoryType: "Classic Shoes",
    inStock: true,
    sizingType: "NUMERIC",
    sizes: ["40", "41", "42", "43", "44", "45"],
    colors: [
      { name: "Dark Brown", hex: "#4A2E1B" },
      { name: "Classic Black", hex: "#18181B" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894436/rawnaq/products/classic-leather-derby-shoes.jpg"],
    defaultStock: 8,
  },
  {
    slug: "comfort-leather-summer-sandals",
    title: "Comfort Anatomical Summer Sandals - Tan",
    description:
      "Ergonomic cork-cushion sandals wrapped in soft leather straps built for effortless walking on warm days.",
    price: 590,
    compareAtPrice: 760,
    department: "FOOTWEAR",
    categoryType: "Sandals",
    inStock: true,
    sizingType: "NUMERIC",
    sizes: ["38", "39", "40", "41", "42", "43", "44"],
    colors: [
      { name: "Saddle Tan", hex: "#B07D56" },
      { name: "Espresso Brown", hex: "#3E2F26" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894440/rawnaq/products/comfort-leather-summer-sandals.jpg"],
    defaultStock: 11,
  },
  {
    slug: "suede-penny-loafers",
    title: "Smart-Casual Suede Penny Loafers - Warm Taupe",
    description:
      "Supple Italian-style suede loafers with flexible driving sole that transitions effortlessly from day to night.",
    price: 1290,
    department: "FOOTWEAR",
    categoryType: "Casual Shoes",
    inStock: true,
    sizingType: "NUMERIC",
    sizes: ["40", "41", "42", "43", "44", "45"],
    colors: [
      { name: "Warm Taupe", hex: "#9E8D7B" },
      { name: "Navy Suede", hex: "#1E293B" },
    ],
    imageUrls: ["https://res.cloudinary.com/e1pgpnsf/image/upload/v1797894464/rawnaq/products/suede-penny-loafers.jpg"],
    defaultStock: 9,
  },
];

async function seedAdmins() {
  const rawAllowed = process.env.ADMIN_ALLOWED_EMAILS || "demo-admin@rawnaq-store.com";
  const primaryEmail =
    rawAllowed
      .split(/[,،\n]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)[0] || "demo-admin@rawnaq-store.com";

  const seedPassword = process.env.ADMIN_SEED_PASSWORD || "DemoAdmin@2026!";
  const passwordHash = await bcrypt.hash(seedPassword, 12);

  const staffAccounts = [
    {
      email: primaryEmail,
      name: process.env.ADMIN_SEED_NAME || "Rawnaq Super Admin",
      role: "SUPER_ADMIN",
    },
    {
      email: "orders-admin@rawnaq-store.com",
      name: "Rawnaq Order Manager",
      role: "ORDER_MANAGER",
    },
    {
      email: "inventory-admin@rawnaq-store.com",
      name: "Rawnaq Inventory Manager",
      role: "INVENTORY_MANAGER",
    },
  ];

  for (const acc of staffAccounts) {
    await prisma.adminUser.upsert({
      where: { email: acc.email },
      create: {
        email: acc.email,
        name: acc.name,
        role: acc.role,
        passwordHash,
        isActive: true,
      },
      update: {
        name: acc.name,
        role: acc.role,
        passwordHash,
        isActive: true,
      },
    });
    console.log(`Admin account ready (${acc.role}): ${acc.email}`);
  }
}

async function seedBranches() {
  const branchesData = [
    {
      id: "branch-nasr-city",
      nameAr: "فرع مدينة نصر (الرئيسي)",
      nameEn: "Nasr City Flagship Branch",
      addressAr: "شارع التسوق الرئيسي، بجوار الحديقة الدولية، مدينة نصر، القاهرة",
      addressEn: "Main Shopping Street, near International Park, Nasr City, Cairo",
      cityAr: "القاهرة",
      cityEn: "Cairo",
      descriptionAr: "الفرع الرئيسي ويضم جميع أقسام الملابس الرجالي والحريمي والأطفال والمفروشات والأحذية.",
      descriptionEn: "Our flagship showroom featuring Men's, Women's, Kids', Bedding, and Footwear collections.",
      bookingPhone: "01000000001",
      whatsappPhone: "01000000001",
      hoursAr: "يومياً من 10 صباحاً حتى 11 مساءً",
      hoursEn: "Daily 10:00 AM – 11:00 PM",
      isPickupPoint: true,
      isActive: true,
      sortOrder: 0,
    },
    {
      id: "branch-new-cairo",
      nameAr: "فرع التجمع الخامس",
      nameEn: "New Cairo Branch",
      addressAr: "شارع التسعين الشمالي، منطقة الأعمال، التجمع الخامس، القاهرة الجديدة",
      addressEn: "North 90th Street, Business District, Fifth Settlement, New Cairo",
      cityAr: "القاهرة الجديدة",
      cityEn: "New Cairo",
      descriptionAr: "فرع عرض عصري مع خدمة الاستلام السريع للطلبات المحجوزة أونلاين.",
      descriptionEn: "Modern showroom offering express pickup for online reservations.",
      bookingPhone: "01000000002",
      whatsappPhone: "01000000002",
      hoursAr: "يومياً من 11 صباحاً حتى 11 مساءً",
      hoursEn: "Daily 11:00 AM – 11:00 PM",
      isPickupPoint: true,
      isActive: true,
      sortOrder: 1,
    },
  ];

  for (const branch of branchesData) {
    await prisma.branch.upsert({
      where: { id: branch.id },
      create: branch,
      update: branch,
    });
  }
  console.log(`Seeded ${branchesData.length} demo branches.`);
}

async function seedCoupons() {
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  const coupons = [
    {
      code: "RAWNAQ10",
      titleAr: "خصم 10% للطلبات فوق 500 ج.م",
      titleEn: "10% off orders over 500 EGP",
      type: "PERCENTAGE",
      value: 10,
      minOrderAmount: 500,
      maxDiscountAmount: 300,
      usageLimit: 500,
      expiresAt: nextYear,
      isActive: true,
    },
    {
      code: "SAVE150",
      titleAr: "خصم فوري 150 ج.م للطلبات فوق 1,200 ج.م",
      titleEn: "150 EGP off orders over 1,200 EGP",
      type: "FIXED",
      value: 150,
      minOrderAmount: 1200,
      maxDiscountAmount: 150,
      usageLimit: 200,
      expiresAt: nextYear,
      isActive: true,
    },
  ];

  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      create: c,
      update: c,
    });
  }
  console.log(`Seeded ${coupons.length} demo coupons.`);
}

async function seedProductsAndVariants() {
  const productMap = new Map<string, string>();

  for (const item of SEED_PRODUCTS) {
    const existing = await prisma.product.findUnique({ where: { slug: item.slug } });
    let productId: string;

    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          title: item.title,
          description: item.description,
          price: item.price,
          compareAtPrice: item.compareAtPrice ?? null,
          department: item.department,
          categoryType: item.categoryType,
          sizingType: item.sizingType,
          sizesJson: JSON.stringify(item.sizes),
          sizePricesJson: JSON.stringify(item.sizePrices || {}),
          sizeCompareAtPricesJson: JSON.stringify(item.sizeCompareAtPrices || {}),
          colorsJson: JSON.stringify(item.colors),
          inStock: item.inStock,
        },
      });
      productId = existing.id;
    } else {
      const created = await prisma.product.create({
        data: {
          slug: item.slug,
          title: item.title,
          description: item.description,
          price: item.price,
          compareAtPrice: item.compareAtPrice ?? null,
          department: item.department,
          categoryType: item.categoryType,
          inStock: item.inStock,
          sizingType: item.sizingType,
          sizesJson: JSON.stringify(item.sizes),
          sizePricesJson: JSON.stringify(item.sizePrices || {}),
          sizeCompareAtPricesJson: JSON.stringify(item.sizeCompareAtPrices || {}),
          colorsJson: JSON.stringify(item.colors),
          isDemo: true,
          images: {
            create: item.imageUrls.map((url, idx) => ({
              url,
              alt: `${item.title} - Image ${idx + 1}`,
              sortOrder: idx,
            })),
          },
        },
      });
      productId = created.id;
    }

    productMap.set(item.slug, productId);

    // Seed ProductVariant rows idempotently
    const sizes = item.sizes.length > 0 ? item.sizes : [""];
    const colors = item.colors.length > 0 ? item.colors : [{ name: "", hex: "" }];
    for (let sIdx = 0; sIdx < sizes.length; sIdx++) {
      for (let cIdx = 0; cIdx < colors.length; cIdx++) {
        const size = sizes[sIdx];
        const color = colors[cIdx].name;

        // Intentionally make 3 specific variants low-stock for admin alerts
        let stockQuantity = item.defaultStock ?? 10;
        if (item.slug === "mens-egyptian-cotton-shirt-classic" && size === "XL" && cIdx === 0) {
          stockQuantity = 2;
        } else if (item.slug === "womens-luxury-crepe-abaya" && size === "M" && cIdx === 0) {
          stockQuantity = 1;
        } else if (item.slug === "minimalist-everyday-sneakers" && size === "42" && cIdx === 0) {
          stockQuantity = 2;
        }

        await prisma.productVariant.upsert({
          where: {
            productId_size_color: {
              productId,
              size,
              color,
            },
          },
          create: {
            productId,
            size,
            color,
            stockQuantity,
            lowStockThreshold: 3,
          },
          update: {},
        });
      }
    }
  }
  console.log(`Seeded ${SEED_PRODUCTS.length} demo products with variant matrices.`);
  return productMap;
}

async function seedCustomersOrdersReviewsMessages(productMap: Map<string, string>) {
  const demoCustomer = await prisma.customerUser.upsert({
    where: { email: "demo-customer@rawnaq-store.com" },
    create: {
      email: "demo-customer@rawnaq-store.com",
      name: "أحمد محمود — Demo Customer",
      defaultPhone: "01012345678",
    },
    update: {},
  });

  // Seed default address if none
  const addrCount = await prisma.customerAddress.count({
    where: { customerUserId: demoCustomer.id },
  });
  if (addrCount === 0) {
    await prisma.customerAddress.create({
      data: {
        customerUserId: demoCustomer.id,
        label: "Home / المنزل",
        recipientName: "أحمد محمود",
        phone: "01012345678",
        area: "مدينة نصر",
        streetAddress: "14 شارع عباس العقاد، الدور الرابع، شقة 8",
        notes: "بجوار صيدلية النيل",
        isDefault: true,
      },
    });
  }

  // Historical orders for analytics & Best-Selling sorting
  const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);
  const seedOrders = [
    {
      referenceCode: "RNQ-DEMO-1001",
      orderType: "DELIVERY",
      status: "DELIVERED",
      paymentMethod: "PAYMOB_CARD",
      paymentStatus: "PAID",
      paymentProvider: "SANDBOX",
      deliveryArea: "مدينة نصر",
      deliveryAddress: "14 شارع عباس العقاد، الدور الرابع",
      deliveryFee: 35,
      createdAt: daysAgo(18),
      slug: "luxury-hotel-duvet-quilt",
      qty: 2,
      price: 2450,
      size: "King 240×260",
      color: "White & Bronze",
    },
    {
      referenceCode: "RNQ-DEMO-1002",
      orderType: "PICKUP",
      status: "PICKED_UP",
      paymentMethod: "COD",
      paymentStatus: "PAID",
      paymentProvider: "NONE",
      pickupBranchId: "branch-nasr-city",
      deliveryFee: 0,
      createdAt: daysAgo(12),
      slug: "mens-egyptian-cotton-shirt-classic",
      qty: 3,
      price: 580,
      size: "L",
      color: "Pure White",
    },
    {
      referenceCode: "RNQ-DEMO-1003",
      orderType: "DELIVERY",
      status: "DELIVERED",
      paymentMethod: "APPLE_PAY",
      paymentStatus: "PAID",
      paymentProvider: "SANDBOX",
      deliveryArea: "التجمع الخامس",
      deliveryAddress: "شارع التسعين الشمالي، فيلا 22",
      deliveryFee: 35,
      createdAt: daysAgo(6),
      slug: "womens-luxury-crepe-abaya",
      qty: 2,
      price: 1250,
      size: "M",
      color: "Warm Champagne",
    },
    {
      referenceCode: "RNQ-DEMO-1004",
      orderType: "DELIVERY",
      status: "OUT_FOR_DELIVERY",
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      paymentProvider: "NONE",
      deliveryArea: "مصر الجديدة",
      deliveryAddress: "8 شارع الميرغني، الدور الثاني",
      deliveryFee: 35,
      createdAt: daysAgo(2),
      slug: "minimalist-everyday-sneakers",
      qty: 2,
      price: 890,
      size: "42",
      color: "Warm Camel",
    },
    {
      referenceCode: "RNQ-DEMO-1005",
      orderType: "PICKUP",
      status: "READY_FOR_PICKUP",
      paymentMethod: "PAYMOB_CARD",
      paymentStatus: "PAID",
      paymentProvider: "SANDBOX",
      pickupBranchId: "branch-new-cairo",
      deliveryFee: 0,
      createdAt: daysAgo(1),
      slug: "mens-pique-polo-shirt",
      qty: 3,
      price: 420,
      size: "L",
      color: "Forest Green",
    },
  ];

  for (const so of seedOrders) {
    const exists = await prisma.order.findUnique({ where: { referenceCode: so.referenceCode } });
    if (exists) continue;
    const productId = productMap.get(so.slug) ?? null;
    const subtotal = so.price * so.qty;
    const prod = SEED_PRODUCTS.find((p) => p.slug === so.slug);
    await prisma.order.create({
      data: {
        referenceCode: so.referenceCode,
        customerUserId: demoCustomer.id,
        pickupBranchId: so.pickupBranchId ?? null,
        orderType: so.orderType,
        customerName: demoCustomer.name,
        customerPhone: demoCustomer.defaultPhone || "01012345678",
        deliveryArea: so.deliveryArea ?? null,
        deliveryAddress: so.deliveryAddress ?? null,
        paymentMethod: so.paymentMethod,
        paymentStatus: so.paymentStatus,
        paymentProvider: so.paymentProvider,
        paidAt: so.paymentStatus === "PAID" ? so.createdAt : null,
        subtotalAmount: subtotal,
        deliveryFee: so.deliveryFee,
        totalAmount: subtotal + so.deliveryFee,
        status: so.status,
        createdAt: so.createdAt,
        updatedAt: so.createdAt,
        items: {
          create: [
            {
              productId,
              productTitleSnapshot: prod?.title || so.slug,
              productImageSnapshot: prod?.imageUrls[0] ?? null,
              unitPriceSnapshot: so.price,
              selectedSize: so.size,
              selectedColor: so.color,
              quantity: so.qty,
            },
          ],
        },
      },
    });
  }
  console.log(`Seeded historical demo orders.`);

  // Seed sample reviews (6 approved + 2 pending)
  const reviewerEmails = [
    "sara.demo@rawnaq-store.com",
    "omar.demo@rawnaq-store.com",
  ];
  const reviewers = [];
  for (const [i, email] of reviewerEmails.entries()) {
    const u = await prisma.customerUser.upsert({
      where: { email },
      create: {
        email,
        name: i === 0 ? "سارة حسن" : "عمر خالد",
      },
      update: {},
    });
    reviewers.push(u);
  }

  const sampleReviews = [
    { slug: "mens-egyptian-cotton-shirt-classic", user: demoCustomer, rating: 5, comment: "خامة ممتازة جداً ومريحة في اللبس، والمقاس مضبوط تماماً.", verified: true, status: "APPROVED" },
    { slug: "womens-luxury-crepe-abaya", user: reviewers[0], rating: 5, comment: "التطريز البرونزي راقي جداً والقماش كريب أصلي.", verified: true, status: "APPROVED" },
    { slug: "luxury-hotel-duvet-quilt", user: demoCustomer, rating: 5, comment: "أفضل طقم لحاف جربته، خامة فندقية فعلاً.", verified: true, status: "APPROVED" },
    { slug: "minimalist-everyday-sneakers", user: reviewers[1], rating: 4, comment: "مريح جداً في المشي اليومي وشكله أنيق.", verified: true, status: "APPROVED" },
    { slug: "mens-pique-polo-shirt", user: reviewers[1], rating: 5, comment: "سعر ممتاز مقابل الجودة وخامة القطن.", verified: false, status: "APPROVED" },
    { slug: "egyptian-cotton-towel-set", user: reviewers[0], rating: 4, comment: "ناعمة وامتصاصها ممتاز بعد الغسيل.", verified: false, status: "APPROVED" },
    { slug: "womens-linen-midi-dress", user: reviewers[0], rating: 5, comment: "بانتظار مراجعة الإدارة: فستان صيفي رائع ومريح.", verified: false, status: "PENDING" },
    { slug: "classic-leather-derby-shoes", user: demoCustomer, rating: 4, comment: "بانتظار مراجعة الإدارة: جلد طبيعي فاخر.", verified: false, status: "PENDING" },
  ];

  for (const r of sampleReviews) {
    const productId = productMap.get(r.slug);
    if (!productId) continue;
    await prisma.review.upsert({
      where: {
        productId_customerUserId: {
          productId,
          customerUserId: r.user.id,
        },
      },
      create: {
        productId,
        customerUserId: r.user.id,
        rating: r.rating,
        comment: r.comment,
        isVerifiedPurchase: r.verified,
        status: r.status,
      },
      update: {},
    });
  }
  console.log("Seeded 6 approved + 2 pending reviews.");

  // Seed 2 contact messages
  const msgCount = await prisma.contactMessage.count();
  if (msgCount === 0) {
    await prisma.contactMessage.createMany({
      data: [
        {
          name: "كريم سمير",
          email: "karim@example.com",
          phone: "01022334455",
          subject: "استفسار عن مقاسات المفروشات",
          message: "هل يتوفر طقم اللحاف الفندقي بمقاس سرير خاص 260×260؟",
          status: "NEW",
        },
        {
          name: "منى علي",
          email: "mona@example.com",
          phone: "01133445566",
          subject: "طلب استبدال مقاس",
          message: "أرغب في معرفة أقرب فرع للاستبدال السريع داخل التجمع الخامس.",
          status: "IN_PROGRESS",
          adminReplyNote: "تم التواصل هاتفياً وإبلاغها بمواعيد فرع التجمع الخامس.",
        },
      ],
    });
    console.log("Seeded 2 sample contact messages.");
  }
}

async function main() {
  await seedAdmins();
  await seedBranches();
  await seedCoupons();
  const productMap = await seedProductsAndVariants();
  await seedCustomersOrdersReviewsMessages(productMap);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("Database seed completed successfully.");
  })
  .catch(async (err) => {
    console.error("Seed error:", err);
    await prisma.$disconnect();
    process.exit(1);
  });
