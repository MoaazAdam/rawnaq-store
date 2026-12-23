"use client";

import { useRouter } from "next/navigation";
import { useId } from "react";
import { Search } from "lucide-react";
import { useLocale } from "@/components/providers/AppProviders";
import { localizePath } from "@/lib/seo";
import { storefrontCopy } from "@/components/store/storefront-copy";

export function StoreSearch({ onSubmit }: { onSubmit?: () => void }) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const c = storefrontCopy(locale);
  const id = useId();
  return (
    <form role="search" className="flex gap-2" onSubmit={(event) => {
      event.preventDefault();
      const value = String(new FormData(event.currentTarget).get("q") || "").trim();
      const params = new URLSearchParams();
      if (value) params.set("q", value);
      onSubmit?.();
      router.push(`${localizePath("/", locale)}${params.size ? `?${params}` : ""}#catalog`);
    }}>
      <label className="sr-only" htmlFor={id}>{t.searchPlaceholder}</label>
      <input id={id} name="q" type="search" placeholder={t.searchPlaceholder} className="ui-field min-w-0" />
      <button type="submit" className="ui-button ui-primary shrink-0"><Search size={18} /><span className="sr-only">{c.search}</span></button>
    </form>
  );
}
