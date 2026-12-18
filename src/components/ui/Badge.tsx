"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";

export type BadgeVariant = "default" | "verified" | "platform";

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export function Badge({
  variant = "default",
  children,
  className = "",
}: BadgeProps) {
  if (variant === "verified") {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-white text-black text-xs font-medium ${className}`}
      >
        <Check className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
        {children}
      </span>
    );
  }

  if (variant === "platform") {
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-[8px] bg-[#1C1C1C] border border-[#2E2E2E] text-white text-xs font-medium ${className}`}
      >
        {children}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[8px] bg-[#141414] border border-[#1F1F1F] text-[#A3A3A3] text-xs font-medium ${className}`}
    >
      {children}
    </span>
  );
}
