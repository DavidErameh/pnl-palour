"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
  tone?: "default" | "error";
}

export function Toast({
  message,
  onDismiss,
  tone = "default",
}: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDismiss, 4500);
    return () => clearTimeout(t);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-[10px] bg-[#141414] border shadow-[0_12px_32px_rgba(0,0,0,0.8)] text-sm ${
        tone === "error"
          ? "border-[#F87171]/60 text-white"
          : "border-[#2E2E2E] text-white"
      }`}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-[#A3A3A3] hover:text-white"
      >
        <X className="w-4 h-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
