"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/providers/AppProviders";
import { OverlayDialog } from "@/components/ui/OverlayDialog";
import { localizePath } from "@/lib/seo";
import { storefrontCopy } from "./storefront-copy";

export function SizeGuide({ sizes }: { sizes: string[] }) {
  const { locale } = useLocale();
  const c = storefrontCopy(locale);
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="text-sm font-semibold text-[var(--accent)] underline underline-offset-4" onClick={() => setOpen(true)}>{c.sizeGuide}</button>
    <OverlayDialog open={open} onClose={() => setOpen(false)} title={c.sizeGuide} closeLabel={c.close}>
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap gap-2">{sizes.map(size => <span key={size} className="ui-panel px-4 py-2">{size}</span>)}</div>
        <Link href={localizePath("/contact", locale)} onClick={() => setOpen(false)} className="text-[var(--accent)] underline">{c.sizeHelp}</Link>
      </div>
    </OverlayDialog>
  </>;
}
