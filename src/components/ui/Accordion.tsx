"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface AccordionProps {
  title: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
  className?: string;
}

export function Accordion({
  title,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
  className = "",
}: AccordionProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = controlledOpen ?? uncontrolledOpen;

  function toggle() {
    const next = !isOpen;
    if (onOpenChange) onOpenChange(next);
    else setUncontrolledOpen(next);
  }

  return (
    <div
      className={`border border-[#1F1F1F] rounded-[14px] bg-[#0A0A0A] overflow-hidden ${className}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={toggle}
        className="w-full px-4 py-3 flex items-center justify-between text-left text-sm font-medium text-white hover:bg-[#1C1C1C] transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-[-2px]"
      >
        <span>{title}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#A3A3A3] transition-transform duration-200 ease-out ${
            isOpen ? "rotate-180" : ""
          }`}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </button>
      {isOpen && (
        <div className="px-4 pb-4 pt-2 border-t border-[#1F1F1F]">
          {children}
        </div>
      )}
    </div>
  );
}
