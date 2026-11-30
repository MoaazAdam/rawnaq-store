import { Suspense } from "react";
import Link from "next/link";
import { MapPin, Clock, MessageCircle, ArrowLeft, ArrowRight, Sparkles, ShieldCheck, Truck } from "lucide-react";
import { prisma } from "@/lib/db";
import { serializeProduct } from "@/lib/products";
import { getPublicStoreConfig } from "@/lib/config";
import { DEPARTMENTS } from "@/lib/constants";
import { getServerLocale } from "@/lib/i18n-server";
import { DEPARTMENT_TRANSLATIONS, getCurrencyLabel, translateArea, UI_STRINGS } from "@/lib/i18n";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { CatalogBrowser } from "@/components/store/CatalogBrowser";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const storeConfig = getPublicStoreConfig();
  const locale = await getServerLocale();
  const t = UI_STRINGS[locale];
  const isRtl = locale === "ar";
  const DirectionalArrow = isRtl ? ArrowLeft : ArrowRight;

  const dbProducts = await prisma.product.findMany({
    include: { images: { orderBy: { sortOrder: "asc" } } },
    orderBy: [{ inStock: "desc" }, { createdAt: "desc" }],
  });

  const products = dbProducts.map(serializeProduct);
  const areas = storeConfig.allowedDeliveryAreas
    .map((a) => translateArea(a, locale))
    .join(isRtl ? "، " : ", ");
  const hoursDisplay = isRtl ? storeConfig.hours : "Daily 10:00 AM – 11:00 PM";
  const addressDisplay = isRtl
    ? storeConfig.address
    : "Nasr City, Cairo — Main Shopping District (Demo Branch)";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />

      <main className="flex-1">
        {/* Editorial Minimalist Hero */}
        <section className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--bg-elevated)]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.brandFull}</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--fg)] leading-[1.2]">
                  {t.heroTitle1}
                  <span className="block text-[var(--accent)] mt-1">{t.heroTitle2}</span>
                </h1>

                <p className="text-base sm:text-lg text-[var(--fg-muted)] max-w-2xl leading-relaxed">
                  {t.heroDesc}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#catalog"
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3.5 text-sm font-bold text-[var(--accent-fg)] hover:opacity-90 transition shadow-sm"
                  >
                    <span>{t.browseCollection}</span>
                    <DirectionalArrow className="w-4 h-4" />
                  </a>
                  <a
                    href={storeConfig.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-3.5 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.askWhatsapp}</span>
                  </a>
                </div>

                {/* Trust Pillars */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
                  <div className="flex items-center gap-2.5 text-xs text-[var(--fg-muted)]">
                    <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>{t.instantShopping}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[var(--fg-muted)]">
                    <Truck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>
                      {t.deliveryInside} {areas} ({storeConfig.deliveryFeeEgp}{" "}
                      {getCurrencyLabel(locale, storeConfig.currencyLabel)})
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[var(--fg-muted)]">
                    <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>{hoursDisplay}</span>
                  </div>
                </div>
              </div>

              {/* Department Quick Cards */}
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                {DEPARTMENTS.map((dept, index) => {
                  const deptText = DEPARTMENT_TRANSLATIONS[dept.key]?.[locale] || dept;
                  return (
                    <Link
                      key={dept.key}
                      href={`/?department=${dept.key}#catalog`}
                      className={`group rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 transition-all hover:border-[var(--accent)] hover:shadow-md ${
                        index === 4 ? "col-span-2" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                          {deptText.label}
                        </span>
                        <DirectionalArrow
                          className={`w-4 h-4 text-[var(--fg-muted)] group-hover:text-[var(--accent)] transition-transform ${
                            isRtl ? "group-hover:-translate-x-1" : "group-hover:translate-x-1"
                          }`}
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-[var(--fg-muted)] line-clamp-2">
                        {deptText.description}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Catalog Browser */}
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] animate-pulse"
                />
              ))}
            </div>
          }
        >
          <CatalogBrowser initialProducts={products} />
        </Suspense>

        {/* Branch & Contact Strip */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-14">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-[var(--fg)]">
                {t.visitUs} {t.brandFull}
              </h2>
              <p className="flex items-center gap-2 text-sm text-[var(--fg-muted)]">
                <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>{addressDisplay}</span>
              </p>
              <p className="flex items-center gap-2 text-sm text-[var(--fg-muted)]">
                <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>{hoursDisplay}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={storeConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {t.whatsappContact} (<bdi dir="ltr">{storeConfig.whatsapp}</bdi>)
                </span>
              </a>
              <Link
                href="/orders"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-3 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition"
              >
                <span>{isRtl ? "متابعة طلباتي" : "My Orders"}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <StoreFooter />
    </div>
  );
}
