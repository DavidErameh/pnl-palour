"use client";

interface ProgressBarProps {
  value: number; // 0..100
  label?: string;
}

export function ProgressBar({ value, label }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div className="w-full space-y-1.5" aria-live="polite">
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#A3A3A3]">{label}</span>
          <span className="text-white tabular-nums">{clamped}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="w-full h-1 rounded-full bg-[#262626] overflow-hidden"
      >
        <div
          className="h-full bg-white transition-[width] duration-150 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
