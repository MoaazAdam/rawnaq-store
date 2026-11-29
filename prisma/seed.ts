if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch {
    // .env optional if environment variables are already set
  }
}
import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { getStorageAdapter } from "../src/lib/storage";

const prisma = new PrismaClient();

interface SeedProductDef {
  slug: string;
  title: string;
  description: string;
  price: number;
  department: "MEN" | "WOMEN" | "KIDS" | "FURNISHINGS" | "FOOTWEAR";
  categoryType: string;
  inStock: boolean;
  sizingType: "LETTERS" | "NUMERIC" | "SMALL_NUMERIC" | "ONE_SIZE" | "CUSTOM";
  sizes: string[];
  sizePrices?: Record<string, number>;
  colors: Array<{ name: string; hex: string }>;
  imageUrls: string[];
}

const SEED_PRODUCTS: SeedProductDef[] = [
  {
    slug: "mens-egyptian-cotton-shirt-classic",
    title: "قميص رجالي قطن مصري فاخر - أبيض كلاسيك",
    description:
      "قميص رجالي أنيق مصنوع من أجود خامات القطن المصري الخالص بملمس ناعم وتهوية مثالية للاستخدام اليومي والمناسبات الرسمية.",
    price: 580,
    department: "MEN",
    categoryType: "قميص",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["M", "L", "XL", "XXL"],
    colors: [
      { name: "أبيض ناصع", hex: "#F5F5F4" },
      { name: "أزرق سماوي", hex: "#60A5FA" },
      { name: "كحلي", hex: "#1E293B" },
    ],
    imageUrls: ["/demo-products/mens-cotton-shirt.jpg"],
  },
  {
    slug: "mens-gabardine-chino-pants",
    title: "بنطلون جبردين رجالي سليم فيت - بيج رملي",
    description:
      "بنطلون جبردين عالي المرونة بقصة متوازنة تجمع بين الراحة والأناقة، مناسب للعمل والخروجات المسائية.",
    price: 650,
    department: "MEN",
    categoryType: "بنطلون",
    inStock: true,
    sizingType: "NUMERIC",
    sizes: ["30", "32", "34", "36", "38"],
    colors: [
      { name: "بيج رملي", hex: "#D6C5A9" },
      { name: "كحلي داكن", hex: "#1E293B" },
      { name: "رمادي فحمي", hex: "#3F3F46" },
    ],
    imageUrls: ["/demo-products/mens-chino-trousers.jpg"],
  },
  {
    slug: "womens-luxury-crepe-abaya",
    title: "عباية كريب فاخرة بتطريز برونزي هادئ",
    description:
      "عباية نسائية راقية من قماش الكريب الملكي الفاخر بلون شامبين دافئ مع تطريز يدوي ناعم على الأكمام، مثالية للمناسبات والاستقبال.",
    price: 1250,
    department: "WOMEN",
    categoryType: "عباية",
    inStock: true,
    sizingType: "LETTERS",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: [
      { name: "شامبين دافئ", hex: "#D6C5A9" },
      { name: "أسود فاحم", hex: "#18181B" },
    ],
    imageUrls: ["/demo-products/womens-crepe-abaya.jpg"],
  },
  {
    slug: "kids-cotton-two-piece-set",
    title: "طقم أطفال قطني مريح قطعتين (زيتي × بيج)",
    description:
      "طقم أطفال عملي ولطيف مكون من سويت شيرت قطن ناعم وبنطلون مريح، لطيف على بشرة الأطفال ومناسب للحركة اليومية.",
    price: 460,
    department: "KIDS",
    categoryType: "طقم أطفال",
    inStock: true,
    sizingType: "SMALL_NUMERIC",
    sizes: ["1", "2", "3", "4"],
    sizePrices: { "1": 420, "2": 440, "3": 460, "4": 480 },
    colors: [
      { name: "زيتي × بيج", hex: "#556B2F" },
      { name: "سماوي × رمادي", hex: "#60A5FA" },
    ],
    imageUrls: ["/demo-products/kids-cotton-set.jpg"],
  },
  {
    slug: "luxury-hotel-duvet-quilt",
    title: "طقم لحاف فندقي قطن ساتان 6 قطع",
    description:
      "طقم مفروشات فندقي فاخر مصنوع من القطن المصري بنسبة 100% مع تطريز برونزي أنيق، يمنح غرفة النوم لمسة فندقية راقية.",
    price: 2450,
    department: "FURNISHINGS",
    categoryType: "طقم لحاف",
    inStock: true,
    sizingType: "CUSTOM",
    sizes: ["سرير كبير 240×260", "سرير أطفال 180×220"],
    sizePrices: { "سرير كبير 240×260": 2450, "سرير أطفال 180×220": 1850 },
    colors: [
      { name: "أبيض × برونزي", hex: "#F5F5F4" },
      { name: "كريمي دافئ", hex: "#EFE6D8" },
    ],
    imageUrls: ["/demo-products/luxury-hotel-duvet.jpg"],
  },
  {
    slug: "minimalist-everyday-sneakers",
    title: "سنيكرز كاجوال مريح - جملي دافئ",
    description:
      "سنيكرز بتصميم عصري وخامات متينة مع نعل طبي مريح ممتص للصدمات، مثالي للمشي الطويل والاستخدام اليومي.",
    price: 890,
    department: "FOOTWEAR",
    categoryType: "سنيكرز",
    inStock: true,
    sizingType: "NUMERIC",
    sizes: ["40", "41", "42", "43", "44", "45"],
    colors: [
      { name: "جملي دافئ", hex: "#9B7338" },
      { name: "أسود × أبيض", hex: "#27272A" },
    ],
    imageUrls: ["/demo-products/casual-brown-sneakers.jpg"],
  },
];

async function seedAdmin() {
  const rawAllowed = process.env.ADMIN_ALLOWED_EMAILS || "demo-admin@rawnaq-store.com";
  const allowedEmails = rawAllowed
    .split(/[,،\n]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const seedPassword = process.env.ADMIN_SEED_PASSWORD || "DemoAdmin@2026!";
  const seedName = process.env.ADMIN_SEED_NAME || "مدير متجر رَونق (تجريبي)";
  const passwordHash = await bcrypt.hash(seedPassword, 12);

  for (const email of allowedEmails) {
    await prisma.adminUser.upsert({
      where: { email },
      create: {
        email,
        name: seedName,
        passwordHash,
        isActive: true,
      },
      update: {
        name: seedName,
        passwordHash,
        isActive: true,
      },
    });
    console.log(`Admin account ready: ${email}`);
  }
}

async function resolveSeedImageUrl(localPublicPath: string, slug: string): Promise<string> {
  const driver = (process.env.STORAGE_DRIVER || "local").trim().toLowerCase();
  if (driver !== "cloudinary") {
    return localPublicPath;
  }

  const filePath = path.join(process.cwd(), "public", localPublicPath.replace(/^\//, ""));
  const buffer = await fs.readFile(filePath);
  const storage = getStorageAdapter();
  const uploaded = await storage.saveImage(
    {
      buffer,
      mimeType: "image/jpeg",
      originalName: `${slug}.jpg`,
    },
    "seed"
  );
  console.log(`Uploaded to Cloudinary: ${uploaded.url}`);
  return uploaded.url;
}

async function seedProducts() {
  const existingCount = await prisma.product.count();
  if (existingCount > 0) {
    console.log(`Skipping product seed (${existingCount} products already exist).`);
    return;
  }

  for (const item of SEED_PRODUCTS) {
    const resolvedImages: Array<{ url: string; alt: string; sortOrder: number }> = [];
    for (let idx = 0; idx < item.imageUrls.length; idx++) {
      const url = await resolveSeedImageUrl(item.imageUrls[idx], item.slug);
      resolvedImages.push({
        url,
        alt: `${item.title} - صورة ${idx + 1}`,
        sortOrder: idx,
      });
    }

    await prisma.product.create({
      data: {
        slug: item.slug,
        title: item.title,
        description: item.description,
        price: item.price,
        department: item.department,
        categoryType: item.categoryType,
        inStock: item.inStock,
        sizingType: item.sizingType,
        sizesJson: JSON.stringify(item.sizes),
        sizePricesJson: JSON.stringify(item.sizePrices || {}),
        colorsJson: JSON.stringify(item.colors),
        isDemo: true,
        images: {
          create: resolvedImages,
        },
      },
    });
    console.log(`Seeded demo product: ${item.title}`);
  }
}

async function main() {
  await seedAdmin();
  await seedProducts();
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
