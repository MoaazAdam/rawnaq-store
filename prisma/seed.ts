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
  },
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
  },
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
  },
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
  },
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
  },
];

async function seedAdmin() {
  const rawAllowed = process.env.ADMIN_ALLOWED_EMAILS || "demo-admin@rawnaq-store.com";
  const allowedEmails = rawAllowed
    .split(/[,،\n]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const seedPassword = process.env.ADMIN_SEED_PASSWORD || "DemoAdmin@2026!";
  const seedName = process.env.ADMIN_SEED_NAME || "Rawnaq Demo Admin";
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

async function seedProducts() {
  for (const item of SEED_PRODUCTS) {
    const existing = await prisma.product.findUnique({ where: { slug: item.slug } });
    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          title: item.title,
          description: item.description,
          categoryType: item.categoryType,
          sizesJson: JSON.stringify(item.sizes),
          sizePricesJson: JSON.stringify(item.sizePrices || {}),
          colorsJson: JSON.stringify(item.colors),
        },
      });
      console.log(`Updated demo product: ${item.title}`);
      continue;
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
          create: item.imageUrls.map((url, idx) => ({
            url,
            alt: `${item.title} - Image ${idx + 1}`,
            sortOrder: idx,
          })),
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
