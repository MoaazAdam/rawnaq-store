import type { Metadata } from "next";
import "./globals.css";
import { getPublicStoreConfig } from "@/lib/config";
import { getServerAdminLocale, getServerLocale } from "@/lib/i18n-server";
import { getSiteUrl, toAbsoluteUrl } from "@/lib/seo";
import { AppProviders } from "@/components/providers/AppProviders";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Inter, Playfair_Display, Cairo, Amiri } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const cairo = Cairo({ subsets: ["arabic"], variable: "--font-cairo", display: "swap", preload: false });
const amiri = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-amiri", display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const storeConfig = getPublicStoreConfig();
  const isAr = locale === "ar";
  const siteUrl = getSiteUrl();
  const ogImage = toAbsoluteUrl("/opengraph-image");

  const defaultTitle = isAr
    ? `${storeConfig.storeName} | أزياء عصرية ومفروشات راقية`
    : `${storeConfig.storeName} | Ready-to-Wear Fashion & Fine Bedding`;

  const description = isAr
    ? "متجر رَونق — Rawnaq للملابس الجاهزة (رجالي، حريمي، أطفال)، المفروشات القطنية المصرية الراقية، والأحذية في القاهرة. استلام مجاني من الفرع أو توصيل محلي سريع."
    : "Rawnaq — Curated ready-to-wear fashion (Men, Women, Kids), hotel-grade Egyptian cotton bedding, and footwear in Cairo. Free in-store pickup or flat-rate local delivery.";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: defaultTitle,
      template: `%s | ${storeConfig.storeName}`,
    },
    description,
    applicationName: storeConfig.storeName,
    keywords: isAr
      ? [
          "متجر رَونق",
          "Rawnaq",
          "ملابس جاهزة القاهرة",
          "ملابس رجالي",
          "ملابس حريمي عبايات",
          "ملابس أطفال قطن",
          "مفروشات قطن مصري",
          "أحذية",
        ]
      : [
          "Rawnaq",
          "Cairo fashion store",
          "Egyptian cotton shirt",
          "luxury crepe abaya",
          "Egyptian cotton bedding",
          "kids cotton outfits",
          "casual sneakers Egypt",
        ],
    openGraph: {
      type: "website",
      siteName: storeConfig.storeName,
      title: defaultTitle,
      description,
      locale: isAr ? "ar_EG" : "en_US",
      alternateLocale: isAr ? ["en_US"] : ["ar_EG"],
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: defaultTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description,
      images: [ogImage],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    manifest: "/manifest.webmanifest",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const storeConfig = getPublicStoreConfig();
  const locale = await getServerLocale();
  const adminLocale = await getServerAdminLocale();

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} data-scroll-behavior="smooth" className={`${inter.variable} ${playfair.variable} ${cairo.variable} ${amiri.variable}`}>
      <body className="min-h-screen antialiased flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <AppProviders
          storeConfig={storeConfig}
          initialLocale={locale}
          initialAdminLocale={adminLocale}
        >
          {children}
          <CartDrawer />
        </AppProviders>
      </body>
    </html>
  );
}
