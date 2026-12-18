"use client";

import { Loader2 } from "lucide-react";

export function Spinner({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <Loader2
      className={`animate-spin text-current ${className}`}
      strokeWidth={1.5}
      aria-hidden="true"
    />
  );
}
