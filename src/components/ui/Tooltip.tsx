"use client";

import type { ReactNode } from "react";

interface TooltipProps {
  content: string;
  children: ReactNode;
}

export function Tooltip({ content, children }: TooltipProps) {
  return (
    <span className="relative group inline-flex w-full">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-2.5 py-1.5 rounded-[8px] bg-[#1C1C1C] border border-[#2E2E2E] text-xs text-white whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.7)] z-40"
      >
        {content}
      </span>
    </span>
  );
}
