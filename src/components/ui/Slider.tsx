"use client";

import type { RefObject } from "react";

interface SliderProps {
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  tickMs?: number[];
  step?: number;
  fillRef?: RefObject<HTMLDivElement | null>;
  thumbRef?: RefObject<HTMLDivElement | null>;
}

/**
 * 4px #262626 track, white fill, 12px white thumb, plus beat-drop tick marks.
 * Supports imperative ref updates for zero-rerender 60fps playback.
 */
export function Slider({
  min,
  max,
  value,
  onChange,
  ariaLabel,
  tickMs = [],
  step = 16,
  fillRef,
  thumbRef,
}: SliderProps) {
  const safeMax = Math.max(1, max);
  const pct = Math.min(100, Math.max(0, ((value - min) / (safeMax - min)) * 100));

  return (
    <div className="relative flex items-center h-6 w-full select-none">
      <div className="relative w-full h-1 rounded-full bg-[#262626] overflow-visible">
        <div
          ref={fillRef}
          className="absolute inset-y-0 left-0 rounded-full bg-white"
          style={{ width: `${pct}%` }}
        />
        {tickMs.map((t, i) => {
          const left = Math.min(100, Math.max(0, (t / safeMax) * 100));
          return (
            <span
              key={`${t}-${i}`}
              style={{ left: `${left}%` }}
              className="absolute -top-1 w-[2px] h-3 bg-[#6B6B6B] pointer-events-none"
            />
          );
        })}
        <div
          ref={thumbRef}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white pointer-events-none"
          style={{ left: `${pct}%` }}
        />
      </div>
      <input
        type="range"
        min={min}
        max={safeMax}
        step={step}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 w-full h-6 opacity-0 cursor-pointer"
      />
    </div>
  );
}
