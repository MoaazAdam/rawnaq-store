"use client";

import { useState } from "react";
import Image, { getImageProps } from "next/image";
import type { Locale } from "@/lib/i18n";

export function DepartmentImage({ src }: { src?: string }) {
  const [failed, setFailed] = useState(false);
  return <img src={failed || !src ? "/images/placeholder-product.svg" : src} alt="" loading="lazy"
    onError={() => setFailed(true)} className="h-full w-full object-cover transition-transform duration-[220ms] group-hover:scale-[1.02]" />;
}

export function HeroCollage({ locale }: { locale: Locale }) {
  const ar = locale === "ar";
  const alt = ar ? "تشكيلة أزياء رَونق" : "Rawnaq fashion collection";
  const { props: desktop } = getImageProps({
    src: "/images/hero/hero-fashion-desktop.jpg", alt,
    width: 1086, height: 1448, sizes: "(min-width: 1440px) 480px, 38vw",
  });
  const { props: mobile } = getImageProps({
    src: "/images/hero/hero-fashion-mobile.jpg", alt,
    width: 1536, height: 1024, sizes: "(min-width: 768px) 560px, calc(100vw - 32px)",
    loading: "eager", fetchPriority: "high",
  });
  return (
    <div className="rawnaq-hero-collage" dir="ltr">
      <div className="rawnaq-hero-photo rawnaq-hero-fashion">
        <picture>
          <source media="(min-width: 1024px)" srcSet={desktop.srcSet || desktop.src} sizes={desktop.srcSet ? desktop.sizes : undefined} />
          <img {...mobile} alt={alt} />
        </picture>
      </div>
      <div className="rawnaq-hero-photo rawnaq-hero-bedding">
        <Image src="/images/hero/hero-bedding.jpg" width={1254} height={1254} sizes="(min-width: 1024px) 25vw, 48vw" alt={ar ? "مفروشات قطنية مصرية" : "Egyptian cotton bedding"} />
      </div>
      <div className="rawnaq-hero-photo rawnaq-hero-footwear">
        <Image src="/images/hero/hero-footwear.jpg" width={1254} height={1254} sizes="(min-width: 1024px) 25vw, 48vw" alt={ar ? "أحذية مختارة" : "Selected footwear"} />
      </div>
    </div>
  );
}
