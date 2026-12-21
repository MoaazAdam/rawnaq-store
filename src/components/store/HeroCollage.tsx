"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";

interface HeroCollageProps {
  locale: Locale;
}

function CollageTile({
  src,
  alt,
  label,
  className,
  fallbackGradient,
}: {
  src: string;
  alt: string;
  label: string;
  className: string;
  fallbackGradient: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg-subtle)] shadow-sm ${className}`}
    >
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="eager"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div
          className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${fallbackGradient} p-6`}
        >
          <span className="text-lg font-bold tracking-wide text-[var(--fg)]/75">{label}</span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent p-4">
        <span className="inline-flex items-center rounded-full border border-white/25 bg-black/35 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          {label}
        </span>
      </div>
    </div>
  );
}

export function HeroCollage({ locale }: HeroCollageProps) {
  const isAr = locale === "ar";
  return (
    <div className="grid grid-cols-12 gap-3 sm:gap-4 h-[360px] sm:h-[440px]">
      <CollageTile
        src="/images/hero/hero-main.jpg"
        alt={isAr ? "تشكيلة الأزياء الراقية من رَونق" : "Rawnaq curated fashion collection"}
        label={isAr ? "أزياء راقية" : "Fine Fashion"}
        className="col-span-7 row-span-2 h-full"
        fallbackGradient="from-[#f3ece2] via-[#e4d5c3] to-[#cbb292]"
      />
      <CollageTile
        src="/images/hero/hero-bedding.jpg"
        alt={isAr ? "مفروشات قطنية فندقية" : "Hotel-grade Egyptian cotton bedding"}
        label={isAr ? "مفروشات فندقية" : "Home & Bedding"}
        className="col-span-5 h-full"
        fallbackGradient="from-[#f7f3ec] via-[#e9e0d3] to-[#d4c4ad]"
      />
      <CollageTile
        src="/images/hero/hero-footwear.jpg"
        alt={isAr ? "أحذية جلدية وكاجوال" : "Classic leather shoes and sneakers"}
        label={isAr ? "أحذية مختارة" : "Footwear"}
        className="col-span-5 h-full"
        fallbackGradient="from-[#efe7dc] via-[#decbb3] to-[#c4a682]"
      />
    </div>
  );
}
