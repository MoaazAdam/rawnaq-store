"use client";

import { useEffect, useRef, useState } from "react";
import { Ban, Pipette } from "lucide-react";

const COMMON_FASHION_SWATCHES = [
  "#18181B",
  "#3F3F46",
  "#71717A",
  "#F5F5F4",
  "#EFE6D8",
  "#D6C5A9",
  "#A89F91",
  "#9B7338",
  "#6B4423",
  "#3E2F26",
  "#1E293B",
  "#2563EB",
  "#60A5FA",
  "#2F4F4F",
  "#556B2F",
  "#9CAF88",
  "#7F1D1D",
  "#BE123C",
  "#F3D5C1",
  "#DFC8B0",
];

interface ColorSwatchPickerProps {
  value: string;
  onChange: (hex: string) => void;
  isRtl?: boolean;
}

export function ColorSwatchPicker({
  value,
  onChange,
  isRtl = true,
}: ColorSwatchPickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0" onKeyDown={event => {
      if (event.key === "Escape" && open) { event.stopPropagation(); setOpen(false); containerRef.current?.querySelector("button")?.focus(); }
    }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={isRtl ? "اختيار درجة اللون" : "Pick color swatch"}
        aria-label={isRtl ? "اختيار درجة اللون" : "Pick color swatch"}
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)] transition"
      >
        {value ? (
          <span
            className="h-5 w-5 rounded-full border border-black/20 shadow-inner"
            style={{ backgroundColor: value }}
          />
        ) : (
          <Ban className="w-4 h-4 text-[var(--fg-muted)]" />
        )}
      </button>

      {open && (
        <div
          className={`absolute top-10 z-50 w-56 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 shadow-xl space-y-2.5 ${
            isRtl ? "right-0" : "left-0"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent)] transition"
          >
            <Ban className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
            <span>{isRtl ? "بدون لون (اسم فقط)" : "No color (text only)"}</span>
          </button>

          <div className="grid grid-cols-5 gap-2 pt-0.5">
            {COMMON_FASHION_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={hex}
                aria-pressed={value.toLowerCase() === hex.toLowerCase()}
                onClick={() => {
                  onChange(hex);
                  setOpen(false);
                }}
                className={`h-7 w-7 rounded-full border transition hover:scale-110 ${
                  value.toLowerCase() === hex.toLowerCase()
                    ? "ring-2 ring-[var(--accent)] ring-offset-1 border-white"
                    : "border-black/20"
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <div className="border-t border-[var(--border)] pt-2">
            <button
              type="button"
              onClick={() => colorInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--fg)] hover:bg-[var(--accent-soft)] transition"
            >
              <Pipette className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{isRtl ? "درجة مخصصة" : "Custom shade"}</span>
            </button>
            <input
              ref={colorInputRef}
              type="color"
              value={value || "#8B6F47"}
              onChange={(e) => onChange(e.target.value)}
              className="sr-only"
            />
          </div>
        </div>
      )}
    </div>
  );
}
