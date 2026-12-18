"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function Drawer({ open, onClose, title, children }: DrawerProps) {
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
      className="fixed inset-0 z-50 bg-black/80 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-sm bg-[#0A0A0A] border-l border-[#1F1F1F] h-full overflow-y-auto p-6 space-y-6 transition-transform duration-250 ease-out">
        <div className="flex items-center justify-between pb-4 border-b border-[#1F1F1F]">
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
