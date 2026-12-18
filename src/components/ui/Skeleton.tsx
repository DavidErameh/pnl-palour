"use client";

export function Skeleton({ className = "h-14 w-full" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-[10px] bg-[#141414] border border-[#1F1F1F] ${className}`}
      aria-hidden="true"
    />
  );
}
