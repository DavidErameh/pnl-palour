"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "icon";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-white text-black font-medium hover:bg-[#E5E5E5] active:bg-[#D4D4D4] active:scale-[0.98]",
  secondary:
    "bg-transparent text-white font-medium border border-white/20 hover:bg-[#1C1C1C] hover:border-white/40",
  ghost:
    "bg-transparent text-[#A3A3A3] font-medium hover:text-white hover:bg-[#1C1C1C]",
  icon: "bg-transparent text-[#A3A3A3] border border-white/20 hover:text-white hover:bg-[#1C1C1C] hover:border-white/40",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-[8px]",
  md: "h-10 px-4 text-sm rounded-[10px]",
  lg: "h-12 px-5 text-sm rounded-[10px]",
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "w-8 h-8 p-0 rounded-[8px]",
  md: "w-10 h-10 p-0 rounded-[10px]",
  lg: "w-12 h-12 p-0 rounded-[10px]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "secondary",
      size = "md",
      loading = false,
      disabled,
      className = "",
      children,
      type = "button",
      ...props
    },
    ref
  ) {
    const isDisabled = Boolean(disabled || loading);
    const sizeCls =
      variant === "icon" ? ICON_SIZE_CLASSES[size] : SIZE_CLASSES[size];

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${sizeCls} ${className}`}
        {...props}
      >
        {loading ? (
          <Loader2
            className="w-4 h-4 animate-spin shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        ) : (
          children
        )}
      </button>
    );
  }
);
