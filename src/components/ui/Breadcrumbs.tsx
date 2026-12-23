import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items, label }: { items: { label: string; href?: string }[]; label: string }) {
  return (
    <nav aria-label={label} className="text-sm text-[var(--fg-muted)]">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-2">
            {index > 0 && <ChevronRight aria-hidden="true" size={14} className="rtl:rotate-180" />}
            {item.href ? <Link href={item.href} className="hover:text-[var(--accent)]">{item.label}</Link> : <span aria-current="page" className="text-[var(--fg)]">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
