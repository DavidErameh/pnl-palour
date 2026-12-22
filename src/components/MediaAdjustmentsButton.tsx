"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { isNeutralAdjustments } from "@/lib/renderer/adjustments";
import type { MediaAdjustments } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";
import { Button } from "./ui/Button";
import { Slider } from "./ui/Slider";

interface AdjustmentRow {
  key: keyof MediaAdjustments;
  label: string;
  min: number;
  max: number;
  step: number;
  /** Slider units -> stored multiplier. */
  fromSlider: (value: number) => number;
  /** Stored multiplier -> slider units. */
  toSlider: (value: number) => number;
  format: (value: number) => string;
}

const ROWS: AdjustmentRow[] = [
  {
    key: "brightness",
    label: "Brightness",
    min: 50,
    max: 150,
    step: 1,
    fromSlider: (v) => v / 100,
    toSlider: (v) => Math.round(v * 100),
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    key: "contrast",
    label: "Contrast",
    min: 50,
    max: 150,
    step: 1,
    fromSlider: (v) => v / 100,
    toSlider: (v) => Math.round(v * 100),
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    key: "saturation",
    label: "Saturation",
    min: 0,
    max: 200,
    step: 1,
    fromSlider: (v) => v / 100,
    toSlider: (v) => Math.round(v * 100),
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    key: "sharpness",
    label: "Sharpness",
    min: 0,
    max: 100,
    step: 1,
    fromSlider: (v) => v / 100,
    toSlider: (v) => Math.round(v * 100),
    format: (v) => `${Math.round(v * 100)}%`,
  },
];

export function MediaAdjustmentsButton() {
  const adjustments = useEditorStore((s) => s.adjustments);
  const setAdjustments = useEditorStore((s) => s.setAdjustments);
  const resetAdjustments = useEditorStore((s) => s.resetAdjustments);

  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const isNeutral = isNeutralAdjustments(adjustments);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <Button
        variant="icon"
        size="sm"
        aria-label="Adjust clip brightness, contrast, saturation and sharpness"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Adjust clip look"
        onClick={() => setOpen((o) => !o)}
        className={open ? "text-white border-white/40 bg-[#1C1C1C]" : ""}
      >
        <span className="relative">
          <SlidersHorizontal
            className="w-4 h-4"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {!isNeutral && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-white"
            />
          )}
        </span>
      </Button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close clip adjustments"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-20 cursor-default"
          />
          <div
            role="dialog"
            aria-label="Clip adjustments"
            className="absolute right-0 top-full z-30 mt-2 w-[250px] rounded-[12px] border border-[#2E2E2E] bg-[#111111] p-3 shadow-[0_16px_40px_rgba(0,0,0,0.65)]"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-medium text-white">
                Clip adjustments
              </span>
              <button
                type="button"
                onClick={resetAdjustments}
                disabled={isNeutral}
                className="inline-flex items-center gap-1 rounded-[6px] px-1.5 py-1 text-[11px] font-medium text-[#A3A3A3] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                Reset
              </button>
            </div>

            <div className="space-y-2.5">
              {ROWS.map((row) => {
                const value = adjustments[row.key];
                return (
                  <div key={row.key}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#A3A3A3]">
                        {row.label}
                      </span>
                      <span className="text-[11px] font-medium tabular-nums text-white">
                        {row.format(value)}
                      </span>
                    </div>
                    <Slider
                      min={row.min}
                      max={row.max}
                      step={row.step}
                      value={row.toSlider(value)}
                      ariaLabel={`${row.label} adjustment`}
                      onChange={(next) =>
                        setAdjustments({ [row.key]: row.fromSlider(next) })
                      }
                    />
                  </div>
                );
              })}
            </div>

            <p className="mt-2.5 text-[10px] leading-relaxed text-[#6B6B6B]">
              Applied to your clip only — card, captions and watermark stay
              untouched.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
