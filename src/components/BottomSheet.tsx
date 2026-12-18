"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./ui/Button";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-end lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-h-[85vh] overflow-y-auto rounded-t-[20px] bg-[#0A0A0A] border-t border-[#2E2E2E] p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#1F1F1F]">
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <Button
            variant="icon"
            size="sm"
            onClick={onClose}
            aria-label={`Close ${title}`}
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
