import type { Metadata } from "next";
import { Cairo, Tajawal } from "next/font/google";
import "./globals.css";
import { getPublicStoreConfig } from "@/lib/config";
import { getServerAdminLocale, getServerLocale } from "@/lib/i18n-server";
import { AppProviders } from "@/components/providers/AppProviders";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { DemoDisclaimerBanner } from "@/components/layout/DemoDisclaimerBanner";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  variable: "--font-tajawal",
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "رَونق — Rawnaq | أزياء عصرية ومفروشات راقية",
    template: "%s | رَونق — Rawnaq",
  },
  description:
    "متجر رَونق — Rawnaq للملابس الجاهزة (رجالي، حريمي، أطفال)، المفروشات الفندقية الراقية، والأحذية. تصفح التشكيلة واحجز في المحل أو اطلب التوصيل بسهولة.",
  keywords: [
    "متجر إلكتروني",
    "رَونق",
    "Rawnaq",
    "ملابس جاهزة",
    "مفروشات راقية",
    "أحذية",
    "تجارة إلكترونية",
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const storeConfig = getPublicStoreConfig();
  const locale = await getServerLocale();
  const adminLocale = await getServerAdminLocale();

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${cairo.variable} ${tajawal.variable}`}
    >
      <body className="min-h-screen antialiased flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <AppProviders
          storeConfig={storeConfig}
          initialLocale={locale}
          initialAdminLocale={adminLocale}
        >
          <DemoDisclaimerBanner />
          {children}
          <CartDrawer />
        </AppProviders>
      </body>
    </html>
  );
}
